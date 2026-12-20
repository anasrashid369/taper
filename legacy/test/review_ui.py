import asyncio, sys, json
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']
SEED=open('/home/claude/app/test/seed.js').read()
# override: flat weights, low food, flat lifts
SEED2="""(()=>{const t=new Date(),K=o=>{const x=new Date(t);x.setDate(x.getDate()+o);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const d={settings:{name:'A',startWeight:59,startDate:K(-60)},onboarded:true,food:{},water:{},weights:[],sessions:[],measures:[],lastBackup:K(0)};
for(let i=60;i>=0;i--)d.weights.push({d:K(-i),kg:+(59+Math.sin(i*1.7)*0.2).toFixed(1)});
const S=(w,r,n=3)=>Array.from({length:n},()=>({w:String(w),r:String(r),done:true}));
for(let w=8;w>=0;w--)for(const o of[0,1,3,4]){const off=-w*7-o;if(off>0)continue;d.sessions.push({id:'s'+off,date:K(off),startedAt:Date.now()+off*864e5,endedAt:Date.now()+off*864e5+3e6,phase:1,dk:'u1',title:'Upper 1',note:'',entries:[{ex:'bench',sets:S(40,8)},{ex:'squat',sets:S(60,8,2)}]})}
for(let i=1;i<=6;i++)d.food[K(-i)]=[{id:'f'+i,slot:'breakfast',name:'Toast',k:1700,p:60,c:200,f:50,q:1}];
localStorage.setItem('taper.v1',JSON.stringify(d));})();"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    try:
      for name,vp in [('desk',{'width':1280,'height':860}),('mb',{'width':390,'height':844})]:
        ctx=await b.new_context(viewport=vp,color_scheme='dark' if name=='mb' else 'light'); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'google' not in m.text and '403' not in m.text else None)
        await pg.add_init_script(SEED2); await pg.goto('file:///home/claude/out/Taper.html?debug#/coach'); await pg.wait_for_timeout(800)
        await pg.evaluate("ui.coachTab='review'") if False else None
        await pg.click('[data-act=coachtab][data-t=review]'); await pg.wait_for_timeout(400)
        txt=(await pg.inner_text('body')).lower()
        print(name,'eat item','under target' in txt,'| stalled', 'stall' in txt or 'flat' in txt)
        await pg.screenshot(path=f'rv-{name}.png',full_page=True)
        if name=='desk':
          k0=await pg.evaluate("window.__taper.db().settings.kcal||null")
          btn=await pg.query_selector('[data-act=kcalup]')
          if btn:
            await btn.click(); await pg.wait_for_timeout(400)
            k1=await pg.evaluate("window.__taper.db().settings.kcal"); print('kcalup',k0,'->',k1,'log',await pg.evaluate("window.__taper.db().coachLog.length"))
          else: print('no kcalup button; actions:',await pg.evaluate("[...document.querySelectorAll('.rv [data-act]')].map(e=>e.dataset.act)"))
          await pg.goto('file:///home/claude/out/Taper.html?debug#/coach'); await pg.wait_for_timeout(300)
          await pg.evaluate("window.ACT&&0")
        await pg.goto('file:///home/claude/out/Taper.html?debug#/today'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f'rv-today-{name}.png')
        print(name,'errors',errs); await ctx.close()
    finally: await b.close()
asyncio.run(main())
