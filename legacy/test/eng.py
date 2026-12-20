import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page()
        pg.on('console',lambda m:print('C:',m.text[:200]))
        pg.on('pageerror',lambda e:print('E:',e))
        await pg.goto('file:///home/claude/app/engine/t.html'); await pg.wait_for_timeout(500)
        r=await pg.evaluate('run()'); print(json.dumps(r,indent=1)); await b.close()
asyncio.run(main())
