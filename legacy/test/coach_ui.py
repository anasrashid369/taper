import asyncio, sys, json
from playwright.async_api import async_playwright
URL='file:///home/claude/out/Taper.html?debug'
ARGS=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']
NOISE=('GPU stall','GL Driver','gl_context','WebGL','OpenGL','I0000','W0000','Created TensorFlow','INFO:')
STUB="""
window.__stubClock = null;
window.__stub = (ex, ar, repSec=3, rest=1.2) => {
  const T = window.__taper; const cyc = repSec + rest;
  T.Engine.detect = async (src) => {
    const t = src && src.currentTime !== undefined && src.tagName === 'VIDEO' && src.src ? src.currentTime : (performance.now() - (window.__stubClock ||= performance.now())) / 1000;
    const u = t % cyc; const ph = u < repSec ? u / repSec : 0;
    const raw = T.simFrame(ex, ph, {});
    return raw.map(p => ({ x: 0.5 + (p.x - 0.5) / ar, y: p.y, visibility: p.visibility }));
  };
};
"""
async def mk(p, **kw):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    ctx=await b.new_context(viewport=kw.get('vp',{'width':1360,'height':900}),permissions=['camera'],timezone_id='Asia/Karachi')
    if kw.get('seed'): await ctx.add_init_script(path=kw['seed'])
    pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGE '+str(e)))
    pg.on('console',lambda m: errs.append('CONSOLE '+m.text[:160]) if m.type=='error' and not any(n in m.text for n in NOISE) else None)
    return b,ctx,pg,errs
async def onboard(pg):
    await pg.goto(URL); await pg.wait_for_timeout(500)
    if await pg.query_selector('[data-act=onboard]'): await pg.click('[data-act=onboard]'); await pg.wait_for_timeout(300)
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m); 
    if not c: ok.f+=1
ok.f=0
async def t_smoke(p):
    for name,vp in [('desk',{'width':1360,'height':900}),('phone',{'width':390,'height':844})]:
        b,ctx,pg,errs=await mk(p,vp=vp,seed='seed.js'); await onboard(pg)
        for r in ['today','train','plan','food','body','progress','coach','guide','me','settings']:
            await pg.evaluate(f"location.hash='#/{r}'"); await pg.wait_for_timeout(250)
        for tab in ['form','posture','review']:
            await pg.evaluate("location.hash='#/coach'"); await pg.click(f'[data-act=coachtab][data-t={tab}]'); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'co-{name}-{tab}.png',full_page=True)
        ok(not errs, f'smoke {name} no errors {errs[:3]}'); await b.close()
async def t_demo(p):
    b,ctx,pg,errs=await mk(p); await onboard(pg)
    await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
    await pg.click('[data-act=rundemo][data-ex=squat]')
    await pg.wait_for_selector('#runRes:not([hidden])',timeout=90000)
    await pg.wait_for_timeout(500)
    txt=await pg.inner_text('#runRes')
    ok('reps' in txt.lower() and 'what i saw' in txt.lower(), 'demo result renders')
    n=await pg.eval_on_selector_all('.rt-r','e=>e.length'); ok(n==6,f'demo found 6 reps (got {n})')
    await pg.click('.rt-r >> nth=2'); await pg.wait_for_timeout(600)
    await pg.click('#rpPlay'); await pg.wait_for_timeout(600)
    await pg.fill('#rpSeek','500') if False else None
    await pg.screenshot(path='co-demo-result.png')
    await pg.evaluate("document.getElementById('runRes').scrollTo(0,9999)"); await pg.wait_for_timeout(200); await pg.screenshot(path='co-demo-result2.png')
    saved=await pg.evaluate("window.__taper.db().formSets.length"); ok(saved==0,'demo set is not saved')
    await pg.click('#runRes [data-act=runclose]'); await pg.wait_for_timeout(300)
    ok(await pg.evaluate("document.getElementById('run').hidden"),'overlay closes')
    ok(not errs, f'demo no errors {errs[:3]}'); await b.close()
async def t_live(p):
    b,ctx,pg,errs=await mk(p,seed='seed.js'); await onboard(pg)
    await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
    await pg.click('[data-act=runlive][data-ex=squat]')
    await pg.wait_for_selector('#hudVis',timeout=60000)
    await pg.evaluate("window.__stubClock=null"); await pg.evaluate(STUB+"; __stub('squat', document.getElementById('runVid').videoWidth/document.getElementById('runVid').videoHeight)")
    await pg.wait_for_timeout(1500)
    vis=await pg.inner_text('#hudVis'); ok('all joints' in vis.lower(), f'prep sees joints: {vis}')
    await pg.screenshot(path='co-live-prep.png')
    await pg.click('[data-act=runcount][data-n="0"]')
    await pg.wait_for_function("parseInt((document.getElementById('hudN')||{}).textContent||'0')>=3",timeout=60000)
    await pg.screenshot(path='co-live-run.png')
    await pg.click('[data-act=runstop]'); await pg.wait_for_selector('#runRes:not([hidden])',timeout=15000); await pg.wait_for_timeout(500)
    n=await pg.eval_on_selector_all('.rt-r','e=>e.length'); ok(n>=3,f'live found {n} reps')
    sets=await pg.evaluate("window.__taper.db().formSets"); ok(len(sets)==1 and sets[0]['reps']==n,'live set saved with reps '+str([s['reps'] for s in sets]))
    await pg.screenshot(path='co-live-result.png')
    await pg.click('#runRes [data-act=runclose]'); await pg.wait_for_timeout(500)
    # history open from stored frames
    await pg.click('[data-act=formopen]'); await pg.wait_for_selector('#runRes:not([hidden])',timeout=10000); await pg.wait_for_timeout(400)
    n2=await pg.eval_on_selector_all('.rt-r','e=>e.length'); ok(n2==n,f'reopened set from storage shows same {n2} reps')
    await pg.click('#runRes [data-act=runclose]'); await pg.wait_for_timeout(300)
    # delete
    await pg.click('[data-act=delform]'); await pg.click('#dlg .btn.danger'); await pg.wait_for_timeout(400)
    ok(await pg.evaluate("window.__taper.db().formSets.length")==0,'delete removes set')
    ok(not errs, f'live no errors {errs[:4]}'); await b.close()
async def t_logger_link(p):
    b,ctx,pg,errs=await mk(p); await onboard(pg)
    await pg.evaluate("location.hash='#/train'"); await pg.wait_for_timeout(300)
    await pg.click('[data-act=start][data-dk=lower1]') if await pg.query_selector('[data-act=start][data-dk=lower1]') else await pg.click('[data-act=start] >> nth=1')
    await pg.wait_for_selector('.ex-card'); 
    btn=await pg.query_selector('[data-act=formcheck][data-lib=squat]')
    if not btn:
        print('squat not in this session, adding'); await pg.click('[data-act=addex]'); await pg.fill('#exq','barbell back squat'); await pg.wait_for_timeout(200); await pg.click('[data-act=pickadd] >> nth=0'); await pg.wait_for_timeout(300)
        btn=await pg.query_selector('[data-act=formcheck]')
    ok(btn is not None,'logger shows Form check button'); await btn.click()
    await pg.wait_for_selector('[data-act=runlive]'); await pg.click('[data-act=runlive]')
    await pg.wait_for_selector('#hudVis',timeout=60000)
    await pg.evaluate(STUB+"; __stub('squat', document.getElementById('runVid').videoWidth/document.getElementById('runVid').videoHeight)")
    await pg.wait_for_timeout(800); await pg.click('[data-act=runcount][data-n="0"]')
    await pg.wait_for_function("parseInt((document.getElementById('hudN')||{}).textContent||'0')>=3",timeout=60000)
    await pg.click('[data-act=runstop]'); await pg.wait_for_selector('#runRes:not([hidden])',timeout=15000)
    uses=await pg.query_selector('[data-act=usereps]'); ok(uses is not None,'result offers to log reps'); n=await uses.get_attribute('data-n'); await uses.click(); await pg.wait_for_timeout(700)
    ticked=await pg.evaluate("window.__taper.db().active.entries.flatMap(e=>e.sets).filter(s=>s.done).map(s=>s.r)"); ok(ticked and ticked[0]==n,f'reps logged into the set: {ticked} vs {n}')
    chip=await pg.inner_text('[data-act=formcheck]'); ok('Form check' in chip and any(c.isdigit() for c in chip),'button shows score: '+chip.strip())
    await pg.screenshot(path='co-logger.png',full_page=False)
    ok(not errs, f'logger link no errors {errs[:4]}'); await b.close()
async def t_video(p):
    b,ctx,pg,errs=await mk(p); await onboard(pg)
    await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
    # real engine, no stub: astronaut photo as a video, expect graceful 'no reps'
    await pg.set_input_files('input[data-chg=coachvideo][data-ex=squat]','astro.mp4')
    await pg.wait_for_selector('#runRes:not([hidden])',timeout=120000); await pg.wait_for_timeout(400)
    txt=await pg.inner_text('#runRes'); ok('No full reps' in txt,'real model on a still clip: graceful no-reps message')
    await pg.screenshot(path='co-video-none.png')
    await pg.click('#runRes [data-act=runclose]'); await pg.wait_for_timeout(300)
    ok(not errs, f'video(real) no errors {errs[:4]}'); await b.close()
async def t_video_stub(p):
    b,ctx,pg,errs=await mk(p); await onboard(pg)
    await pg.evaluate("location.hash='#/coach'"); await pg.wait_for_timeout(300)
    await pg.evaluate(STUB+"; __stub('curl', 640/360, 3, 1.0)")
    await pg.click('[data-act=coachex][data-k=curl]'); await pg.wait_for_timeout(200)
    await pg.set_input_files('input[data-chg=coachvideo][data-ex=curl]','long.mp4')
    await pg.wait_for_selector('#runRes:not([hidden])',timeout=120000); await pg.wait_for_timeout(500)
    n=await pg.eval_on_selector_all('.rt-r','e=>e.length'); ok(n>=4,f'video file path counted {n} curls')
    sets=await pg.evaluate("window.__taper.db().formSets"); ok(len(sets)==1 and sets[0]['src']=='video','video set saved')
    ok(not errs, f'video(stub) no errors {errs[:4]}'); await b.close()
async def t_posture(p):
    b,ctx,pg,errs=await mk(p); await onboard(pg)
    await pg.evaluate("location.hash='#/coach'"); await pg.click('[data-act=coachtab][data-t=posture]'); await pg.wait_for_timeout(300)
    await pg.click('[data-act=postureStart]'); await pg.wait_for_selector('[data-chg=postfile]',state='attached')
    await pg.set_input_files('input[data-chg=postfile]','astro.jpg')
    await pg.wait_for_selector('#runRes:not([hidden])',timeout=90000); await pg.wait_for_timeout(500)
    txt=await pg.inner_text('#runRes'); ok('not fully in frame' in txt.lower() and 'will not guess' in txt,'partial body refused with guidance'); ok(await pg.query_selector('[data-act=postsave]') is None,'no save button for a partial body'); await pg.screenshot(path='co-posture.png')
    await pg.click('#runRes [data-act=runclose]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='co-posture-tab.png',full_page=True)
    ok(not errs, f'posture no errors {errs[:4]}'); await b.close()
async def main():
    which=sys.argv[1:] or ['smoke','demo','live','logger','video','videostub','posture']
    async with async_playwright() as p:
        for w in which:
            print('==',w)
            try: await {'smoke':t_smoke,'demo':t_demo,'live':t_live,'logger':t_logger_link,'video':t_video,'videostub':t_video_stub,'posture':t_posture}[w](p)
            except Exception as e: ok(False,f'{w} crashed: {str(e)[:300]}')
    print('FAILURES',ok.f)
asyncio.run(main())
