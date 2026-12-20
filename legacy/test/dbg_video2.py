import asyncio,sys
sys.argv=['x','none']
import importlib.util
spec=importlib.util.spec_from_file_location('cu','/home/claude/app/test/coach_ui.py'); cu=importlib.util.module_from_spec(spec); spec.loader.exec_module(cu)
from playwright.async_api import async_playwright
async def go():
    async with async_playwright() as p:
        b,ctx,pg,errs=await cu.mk(p); await cu.onboard(pg)
        pg.on('console',lambda m: print('C:',m.text[:150]) if m.type in('error','warning') else None)
        await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
        await pg.evaluate(cu.STUB+"; __stub('curl', 640/360, 3, 1.0)")
        await pg.click('[data-act=coachex][data-k=curl]'); await pg.wait_for_timeout(200)
        await pg.set_input_files('input[data-chg=coachvideo][data-ex=curl]','long.mp4')
        for i in range(14):
            await pg.wait_for_timeout(3000)
            st=await pg.evaluate("""()=>{const T=window.__taper, r=T.R; const v=document.getElementById('runVid'); return r?{stage:r.stage,frames:r.frames.length,t:v&&v.currentTime,paused:v&&v.paused,ended:v&&v.ended,hud:(document.getElementById('hud')||{}).innerText.replace(/\\n/g,' ')}:'noR'}""")
            print(i,st)
            if st=='noR' or (isinstance(st,dict) and st['stage']=='result'): break
        print(errs); await b.close()
asyncio.run(go())
