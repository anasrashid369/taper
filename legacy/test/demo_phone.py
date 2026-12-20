import asyncio,sys
sys.path.insert(0,'/home/claude/app/test')
import importlib.util
spec=importlib.util.spec_from_file_location('cu','/home/claude/app/test/coach_ui.py'); cu=importlib.util.module_from_spec(spec); sys.argv=['x','none']; spec.loader.exec_module(cu)
from playwright.async_api import async_playwright
async def go():
    async with async_playwright() as p:
        b,ctx,pg,errs=await cu.mk(p,vp={'width':390,'height':844}); await cu.onboard(pg)
        await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='co-phone-form.png',full_page=True)
        await pg.click('[data-act=rundemo][data-ex=squat]')
        await pg.wait_for_selector('#runRes:not([hidden])',timeout=90000); await pg.wait_for_timeout(600)
        await pg.click('.rt-r >> nth=3'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='co-phone-res1.png')
        await pg.evaluate("document.getElementById('runRes').scrollTo(0,700)"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='co-phone-res2.png')
        print(errs); await b.close()
asyncio.run(go())
