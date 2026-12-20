const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('/home/claude/app/src/coach-math.js','utf8');
const ctx={Math,console,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),Int16Array,Uint8Array,Array,Object,Number,String};
ctx.clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
vm.createContext(ctx);
vm.runInContext(src+';this.api={analyseSet,simSet,packFrames,unpackFrames,simFrame,COACH,KEEP,angleAt,pt,L,jointAngles};',ctx);
const A=ctx.api; let fail=0;
const ok=(c,m)=>{ if(!c){fail++;console.log('FAIL',m)} else console.log('ok  ',m) };
const AR=16/9;
function run(ex,opts,ar=AR){ const fr=A.simSet(ex,{...opts,ar}); return A.analyseSet(ex,fr,ar); }
// geometry sanity: knee angle in sim equals what we asked
{ const f=A.simFrame('squat',0.5,{}); const fr={t:0,p:[]}; A.KEEP.forEach((n,i)=>{const r=f[n]; fr.p.push(r.x,r.y,r.visibility)}); const j=A.jointAngles(fr,{side:'l',ar:1}); ok(Math.abs(j.knee-84)<2,'sim squat bottom knee ~84, got '+j.knee.toFixed(1)); }
for(const ex of ['squat','pull','curl','pushup','hinge']){
  const r=run(ex,{reps:6});
  ok(r.reps.length===6, ex+' counts 6 reps (got '+r.reps.length+')');
  ok(r.view==='side', ex+' view side (got '+r.view+')');
  const bad=r.reps.filter(x=>x.flags.some(f=>f.sev==='major')).length;
  ok(bad===0, ex+' clean set has no major flags (got '+bad+') '+JSON.stringify(r.reps.map(x=>x.flags.map(f=>f.id))));
  ok(r.score>=85, ex+' clean set score '+r.score);
}
// flaws
let r;
r=run('squat',{reps:5,per:()=>({depth:0.55})}); ok(r.reps.length===5&&r.reps.every(x=>x.flags.some(f=>f.id==='shallow')),'shallow squat flagged: '+JSON.stringify(r.reps.map(x=>[x.m.min,x.m.depth,x.flags.map(f=>f.id)])));
r=run('squat',{reps:5,per:()=>({lean:0.75})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='lean')),'excess lean flagged '+JSON.stringify(r.reps.map(x=>x.m.lean)));
r=run('squat',{reps:5,per:()=>({slow:0.2})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='fast')),'fast descent flagged (reps '+r.reps.length+')');
r=run('squat',{reps:6,per:i=>({depth:i<3?1:0.6})}); ok(r.notes.some(n=>/range shrank|shallow/i.test(n)),'fatigue / depth note: '+r.notes.join(' | '));
r=run('curl',{reps:5,per:()=>({drift:0.55})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='elbow')),'elbow drift flagged '+JSON.stringify(r.reps.map(x=>[x.m.drift,x.flags.map(f=>f.id)])));
r=run('curl',{reps:5,per:()=>({sway:0.3})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='swing')),'curl body swing flagged '+JSON.stringify(r.reps.map(x=>[x.m.sway])));
r=run('curl',{reps:5,per:()=>({depth:0.4})}); ok(r.reps.length===0||r.reps.every(x=>x.flags.some(f=>f.id==='partial')),'half curl flagged/ignored: '+r.reps.length);
r=run('pull',{reps:5,per:()=>({sway:0.5})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='swing')),'pull swing flagged '+JSON.stringify(r.reps.map(x=>[x.m.sway])));
r=run('pull',{reps:5,per:()=>({depth:0.55})}); ok(r.reps.every(x=>x.flags.some(f=>f.id==='partial')),'half pull flagged '+JSON.stringify(r.reps.map(x=>[x.m.top])));
r=run('pushup',{reps:6,per:()=>({sag:0.06})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='sag')),'push-up sag flagged '+JSON.stringify(r.reps.map(x=>[x.m.line,x.flags.map(f=>f.id)])));
r=run('pushup',{reps:6,per:()=>({depth:0.5})}); ok(r.reps.every(x=>x.flags.some(f=>f.id==='shallow')),'shallow push-up flagged '+JSON.stringify(r.reps.map(x=>[x.m.min])));
r=run('hinge',{reps:5,per:()=>({squatty:1})}); ok(r.reps.some(x=>x.flags.some(f=>f.id==='squatty')),'RDL turned squat flagged '+JSON.stringify(r.reps.map(x=>[x.m.knee,x.m.hip])));
// robustness
r=A.analyseSet('squat',A.simSet('squat',{reps:0,ar:AR}),AR); ok(r.reps.length===0&&r.notes.length>0,'no reps gives helpful note: '+r.notes[0]);
r=A.analyseSet('squat',[],AR); ok(r.reps.length===0,'empty input safe');
r=run('squat',{reps:6,jitter:0.012}); ok(r.reps.length===6,'noisy input still 6 reps ('+r.reps.length+')');
r=run('squat',{reps:6,fps:8}); ok(r.reps.length===6,'low fps (8) still 6 reps ('+r.reps.length+')');
r=run('squat',{reps:6,fps:30}); ok(r.reps.length===6,'30 fps 6 reps');
r=run('squat',{reps:5},0.75); ok(r.reps.length===5&&r.reps.every(x=>x.flags.every(f=>f.sev!=='major')),'portrait 3:4 frame still clean: '+JSON.stringify(r.reps.map(x=>x.flags.map(f=>f.id))));
// pack/unpack roundtrip
{ const fr=A.simSet('squat',{reps:3,ar:AR}); const u=A.unpackFrames(A.packFrames(fr)); const a=A.analyseSet('squat',fr,AR),b=A.analyseSet('squat',u,AR); ok(u.length===fr.length&&a.reps.length===b.reps.length&&Math.abs(a.score-b.score)<=2,'pack/unpack keeps analysis ('+a.reps.length+','+b.reps.length+') bytes '+A.packFrames(fr).length); }
console.log(fail?('FAILED '+fail):'ALL PASSED'); process.exit(fail?1:0);
