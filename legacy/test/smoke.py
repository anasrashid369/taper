import asyncio, json, sys
from playwright.async_api import async_playwright

URL = 'file:///home/claude/out/Taper.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for name, vp in [('desk', {'width':1360,'height':900}), ('phone', {'width':390,'height':844})]:
            ctx = await b.new_context(viewport=vp, device_scale_factor=1, timezone_id='Asia/Karachi')
            pg = await ctx.new_page()
            pg.on('console', lambda m, n=name: errs.append((n, m.type, m.text)) if m.type in ('error','warning') else None)
            pg.on('pageerror', lambda e, n=name: errs.append((n, 'pageerror', str(e))))
            await pg.goto(URL); await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'/home/claude/app/test/{name}-0-onboard.png')
            await pg.click('[data-act=onboard]'); await pg.wait_for_timeout(300)
            for r in ['today','train','plan','food','body','progress','guide','me','settings']:
                await pg.evaluate(f"location.hash='#/{r}'"); await pg.wait_for_timeout(350)
                await pg.screenshot(path=f'/home/claude/app/test/{name}-{r}.png', full_page=True)
            await ctx.close()
        print(json.dumps(errs, indent=1))
        await b.close()
asyncio.run(main())
