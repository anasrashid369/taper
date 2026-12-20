import asyncio, sys
from playwright.async_api import async_playwright
from coach_ui import mk, onboard, ok, STUB, ARGS
async def t_nocam(p):
    # camera permission NOT granted + no fake device => getUserMedia rejects
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=[a for a in ARGS if 'fake' not in a])
    try:
        ctx=await b.new_context(viewport={'width':1100,'height':800}); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/out/Taper.html?debug'); await pg.wait_for_timeout(500)
        if await pg.query_selector('[data-act=onboard]'): await pg.click('[data-act=onboard]'); await pg.wait_for_timeout(300)
        await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
        await pg.click('[data-act=runlive][data-ex=squat]'); await pg.wait_for_timeout(3500)
        t=(await pg.inner_text('#run')).lower(); print(repr(t[:300]))
        ok(('camera' in t) and ('video' in t or 'demo' in t),'no-camera message offers video / demo')
        ok(await pg.query_selector('[data-act=runclose]') is not None,'close button present')
        await pg.click('#run [data-act=runclose]'); await pg.wait_for_timeout(300)
        ok(await pg.evaluate("document.getElementById('run').hidden"),'overlay closes')
        # bad file
        await pg.click('[data-act=runlive][data-ex=squat]'); await pg.wait_for_timeout(1500)
        inp=await pg.query_selector('#run input[type=file]')
        if inp:
            open('bad.mp4','wb').write(b'not a video at all'*50)
            await inp.set_input_files('bad.mp4'); await pg.wait_for_timeout(4000)
            t=(await pg.inner_text('#run')).lower(); print(repr(t[:250]))
            ok('could not' in t or "can't" in t or 'cannot' in t or 'unsupported' in t or 'try' in t,'bad video file gives a message')
            ok(await pg.evaluate("!document.getElementById('run').hidden") and await pg.query_selector('[data-act=runclose]') is not None,'still closable')
        ok(not errs,'no page errors '+str(errs))
    finally: await b.close()
async def t_midrun(p):
    b,ctx,pg,errs=await mk(p,seed='seed.js'); 
    try:
        await onboard(pg); await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
        await pg.click('[data-act=runlive][data-ex=squat]'); await pg.wait_for_selector('#hudVis',timeout=60000)
        await pg.evaluate(STUB+"; __stub('squat', 1.33)"); await pg.wait_for_timeout(800)
        await pg.click('[data-act=runcount][data-n="0"]'); await pg.wait_for_timeout(2500)
        await pg.go_back(); await pg.wait_for_timeout(600)   # browser back during run
        ok(await pg.evaluate("document.getElementById('run').hidden"),'back button closes the run')
        tracks=await pg.evaluate("[...document.querySelectorAll('video')].filter(v=>v.srcObject).length"); ok(tracks==0,'camera released '+str(tracks))
        ok(await pg.evaluate("window.__taper.db().formSets.length")==0,'unfinished set not saved')
        # Escape closes
        await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
        await pg.click('[data-act=rundemo][data-ex=squat]'); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        ok(await pg.evaluate("document.getElementById('run').hidden"),'Escape closes overlay')
        ok(not errs,'no errors '+str(errs))
    finally: await b.close()
async def t_backup(p):
    b,ctx,pg,errs=await mk(p,seed='seed.js')
    try:
        await onboard(pg); await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
        await pg.click('[data-act=runlive][data-ex=squat]'); await pg.wait_for_selector('#hudVis',timeout=60000)
        await pg.evaluate(STUB+"; __stub('squat', 1.33)"); await pg.wait_for_timeout(1200)
        await pg.click('[data-act=runcount][data-n="0"]')
        await pg.wait_for_function("parseInt((document.getElementById('hudN')||{}).textContent||'0')>=2",timeout=60000)
        await pg.click('[data-act=runstop]'); await pg.wait_for_selector('#runRes:not([hidden])',timeout=15000)
        await pg.click('#runRes [data-act=runclose]'); await pg.wait_for_timeout(500)
        n1=await pg.evaluate("window.__taper.idb.all('coach').then(m=>Object.keys(m||{}).length)"); ok(n1==1,'coach frames stored: '+str(n1))
        await pg.evaluate("location.hash='#/settings'"); await pg.wait_for_timeout(400)
        async with pg.expect_download() as dl: await pg.click('[data-act=export]')
        d=await dl.value; await d.save_as('bk.json'); import json; bk=json.load(open('bk.json'))
        ok(len(bk.get('coach',{}))==1 and len(bk['data']['formSets'])==1,'backup contains the replay + set')
        await pg.evaluate("window.__taper.idb.clear()"); n0=await pg.evaluate("window.__taper.idb.all('coach').then(m=>Object.keys(m||{}).length)"); ok(n0==0,'cleared')
        await pg.set_input_files('input[data-chg=import]','bk.json'); await pg.wait_for_selector('#dlg .btn:not(.ghost)',timeout=5000); await pg.click('#dlg .btn:not(.ghost)'); await pg.wait_for_timeout(1000)
        n2=await pg.evaluate("window.__taper.idb.all('coach').then(m=>Object.keys(m||{}).length)"); ok(n2==1,'restored replay frames: '+str(n2))
        await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(400)
        await pg.click('[data-act=formopen]'); await pg.wait_for_selector('#runRes:not([hidden])',timeout=10000)
        ok(await pg.eval_on_selector_all('.rt-r','e=>e.length')>=2,'restored set opens with reps')
        ok(not errs,'no errors '+str(errs))
    finally: await b.close()
async def main():
    async with async_playwright() as p:
        for n in sys.argv[1:]: print('==',n); await globals()['t_'+n](p)
asyncio.run(main())
