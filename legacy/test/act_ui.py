import asyncio
from playwright.async_api import async_playwright
SEED=open('review_ui.py').read().split('SEED2="""')[1].split('"""')[0].replace("k:1700,p:60","k:2800,p:140")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    try:
      ctx=await b.new_context(viewport={'width':1280,'height':860}); pg=await ctx.new_page(); errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.add_init_script(SEED); await pg.goto('file:///home/claude/out/Taper.html?debug#/coach'); await pg.wait_for_timeout(800)
      await pg.click('[data-act=coachtab][data-t=review]'); await pg.wait_for_timeout(300)
      print('actions',await pg.evaluate("[...document.querySelectorAll('.rv [data-act]')].map(e=>e.dataset.act)"))
      k0=await pg.evaluate("window.__taper.db().settings.kcal")
      b1=await pg.query_selector('[data-act=kcalup]')
      if b1:
        await b1.click(); await pg.wait_for_timeout(300)
        print('kcal',k0,'->',await pg.evaluate("window.__taper.db().settings.kcal"),'log',await pg.evaluate("window.__taper.db().coachLog.map(l=>l.t)"))
      b2=await pg.query_selector('[data-act=startdeload]')
      if b2:
        await b2.click(); await pg.wait_for_timeout(300)
        print('deload',await pg.evaluate("window.__taper.db().deload"))
      await pg.goto('file:///home/claude/out/Taper.html?debug#/train'); await pg.wait_for_timeout(600)
      print('banner', 'deload' in (await pg.inner_text('body')).lower())
      await pg.screenshot(path='act-train.png')
      sb=await pg.query_selector('[data-act=start]')
      if sb:
        await sb.click(); await pg.wait_for_timeout(600)
        print('session',await pg.evaluate("(()=>{const a=window.__taper.db().active; return a? a.entries.map(e=>[e.ex,e.sets.length,e.sets[0].w]):null})()"))
      else: print('no start btn', await pg.evaluate("[...document.querySelectorAll('[data-act]')].map(e=>e.dataset.act).slice(0,12)"))
      print('errors',errs)
    finally: await b.close()
asyncio.run(main())
