const fs=require('fs'),vm=require('vm');
const ctx={Math,console,btoa,atob,Int16Array,Uint8Array};ctx.clamp=(v,a,b)=>Math.min(b,Math.max(a,v));vm.createContext(ctx);
vm.runInContext(fs.readFileSync('/home/claude/app/src/coach-math.js','utf8')+';this.api={simFrame,KEEP,L,angleAt};',ctx);
const f=ctx.api.simFrame('pushup',0.5,{sag:0.06}),g=n=>({x:f[n].x,y:f[n].y});
const s=g(11),h=g(23),a=g(27),k=g(25);console.log(s,h,a,k,ctx.api.angleAt(s,h,a));
