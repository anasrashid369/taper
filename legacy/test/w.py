import asyncio
from playwright.async_api import async_playwright
SEED2=open('review_ui.py').read().split('SEED2="""')[1].split('"""')[0]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':390,'height':844}); pg=await ctx.new_page()
    await pg.add_init_script(SEED2); await pg.goto('file:///home/claude/out/Taper.html#/today'); await pg.wait_for_timeout(2500)
    print(await pg.evaluate("""(()=>{const c=[...document.querySelectorAll(".card")].find(e=>e.innerText.startsWith("FUEL"));const s=getComputedStyle(c);return Math.round(c.getBoundingClientRect().width)})()"""))
    print(await pg.evaluate("document.documentElement.scrollWidth"))
    await b.close()
asyncio.run(main())
