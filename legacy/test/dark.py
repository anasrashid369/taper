import asyncio, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/out/Taper.html'
scheme=sys.argv[1] if len(sys.argv)>1 else 'dark'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for name,vp in [('dk',{'width':1360,'height':900}),('mb',{'width':390,'height':844})]:
            ctx=await b.new_context(viewport=vp,color_scheme=scheme,timezone_id='Asia/Karachi',device_scale_factor=1)
            await ctx.add_init_script(path='seed.js')
            pg=await ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(600)
            for r in ['today','progress','body','food','train','me']:
                await pg.evaluate(f"location.hash='#/{r}'"); await pg.wait_for_timeout(400)
                await pg.screenshot(path=f'{name}-{r}.png',full_page=True)
            print(name,errs)
        await b.close()
asyncio.run(main())
