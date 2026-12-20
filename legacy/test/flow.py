import asyncio, json
from playwright.async_api import async_playwright
URL='file:///home/claude/out/Taper.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,timezone_id='Asia/Karachi',permissions=[])
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(500)
        await pg.fill('#ob-w','59'); await pg.click('[data-act=onboard]')
        # start a session from Today
        await pg.click('[data-act=start]'); await pg.wait_for_timeout(300)
        print('route',await pg.evaluate('location.hash'))
        # fill first exercise: bench 3 sets
        sets=pg.locator('.ex-card').first.locator('.set:not(.head)')
        for i in range(3):
            await sets.nth(i).locator('input').nth(0).fill('30')
            await sets.nth(i).locator('input').nth(1).fill(str(10-i))
            await sets.nth(i).locator('.tick').click()
        await pg.wait_for_timeout(400)
        print('rest visible', await pg.is_visible('#rest'), await pg.inner_text('#restTime'))
        await pg.screenshot(path='p-logger.png')
        await pg.click('#rest [data-act=restadd][data-s="15"]')
        # tick one set of second exercise with blank reps
        s2=pg.locator('.ex-card').nth(1).locator('.set:not(.head)').first
        await s2.locator('input').nth(0).fill('35'); await s2.locator('.tick').click()
        print('progress', await pg.inner_text('#prog'))
        # info dialog
        await pg.locator('.ex-card').first.locator('h3 button').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path='p-info.png')
        await pg.fill('#vidIn','https://www.youtube.com/watch?v=abc'); await pg.click('[data-act=savevid]'); await pg.wait_for_timeout(200)
        print('saved link btn', await pg.locator('dialog a:has-text("My saved video")').count())
        await pg.keyboard.press('Escape')
        # reload persists active session
        await pg.reload(); await pg.wait_for_timeout(400)
        print('after reload active', await pg.evaluate("JSON.parse(localStorage.getItem('taper.v1')).active!==null"))
        # finish
        await pg.click('.logger-head [data-act=finish]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='p-confirm.png')
        await pg.click('dialog .btn.solid'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='p-summary.png')
        await pg.click('dialog [data-act=close]'); await pg.wait_for_timeout(300)
        print('sessions', await pg.evaluate("JSON.parse(localStorage.getItem('taper.v1')).sessions.length"))
        # second session next-time hint
        await pg.click('#tabs [href="#/train"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='p-train.png',full_page=True)
        await pg.click('.card [data-act=start]:has-text("Upper 1")'); await pg.wait_for_timeout(400)
        print('hint', (await pg.locator('.ex-card').first.locator('.hint').inner_text()).replace('\n',' | '))
        print('prefill w', await pg.locator('.ex-card').first.locator('.set input').first.input_value())
        await pg.click('.logger-head [data-act=finish]'); await pg.wait_for_timeout(200)
        await pg.click('dialog [data-act=close], dialog .btn.ghost') if await pg.locator('dialog .btn.danger').count() else None
        # food
        await pg.goto(URL+'#/food'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=addfood][data-slot=breakfast]'); await pg.wait_for_timeout(200)
        await pg.fill('dialog input[data-inp=foodq]','roti'); await pg.click('dialog [data-act=foodamt]'); await pg.wait_for_timeout(200)
        await pg.fill('#amt','2'); await pg.click('[data-act=savefood]'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=addfood][data-slot=breakfast]'); await pg.fill('dialog input[data-inp=foodq]','paratha'); await pg.click('dialog [data-act=foodamt]'); await pg.fill('#amt','2'); await pg.click('[data-act=savefood]'); await pg.wait_for_timeout(300)
        await pg.click('[data-act=sampleday]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='p-food.png',full_page=True)
        print('fat warn', await pg.locator('.slot-warn').count())
        # body
        await pg.goto(URL+'#/body'); await pg.wait_for_timeout(300)
        for i,kg in enumerate([59,59.2,59.1,59.5,59.4,59.8,60.0,60.1]):
            pass
        await pg.evaluate("""()=>{ const d=JSON.parse(localStorage.getItem('taper.v1')); d.weights=[]; const t=new Date(); for(let i=40;i>=0;i--){ const x=new Date(t); x.setDate(x.getDate()-i); const k=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); d.weights.push({d:k,kg:+(59+ (40-i)*0.02 + Math.sin(i)*0.3).toFixed(1)}) } d.settings.startDate=d.weights[0].d; localStorage.setItem('taper.v1',JSON.stringify(d)); }""")
        await pg.reload(); await pg.wait_for_timeout(400)
        await pg.screenshot(path='p-body.png',full_page=True)
        await pg.click('[data-act=bodytab][data-t=measure]'); await pg.fill('#m-waist','72'); await pg.fill('#m-chest','88'); await pg.fill('#m-shoulders','108'); await pg.click('[data-act=addmeasure]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='p-measure.png',full_page=True)
        await pg.goto(URL+'#/progress'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='p-progress.png',full_page=True)
        await pg.goto(URL+'#/guide'); await pg.fill('input[data-inp=guideq]','cramp'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='p-guide.png',full_page=True)
        print('errors',errs)
        await b.close()
asyncio.run(main())
