import base64, pathlib
src = pathlib.Path('/home/claude/app/src')
def b64(n): return base64.b64encode((src/n).read_bytes()).decode()
fonts = f"""
@font-face{{font-family:'Instrument Serif';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,{b64('serif.woff2')}) format('woff2');}}
@font-face{{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,{b64('serif-i.woff2')}) format('woff2');}}
@font-face{{font-family:'Geist';font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,{b64('sans.woff2')}) format('woff2');}}
@font-face{{font-family:'Geist Mono';font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,{b64('mono.woff2')}) format('woff2');}}
"""
order = ['data-ex.js','data-misc.js','data-guide.js','core.js','coach-math.js','views-train.js','views-track.js','review.js','views-coach.js','views-me.js','main.js']
js = '\n'.join((src/f).read_text() for f in order)
html = (src/'index.html').read_text()
html = html.replace('/*FONTS*/', fonts).replace('/*CSS*/', (src/'styles.css').read_text()).replace('/*JS*/', js).replace('/*ENGINE*/', (pathlib.Path('/home/claude/app/engine/engine.json')).read_text())
out = pathlib.Path('/home/claude/out/Taper.html'); out.parent.mkdir(exist_ok=True); out.write_text(html)
print('built', out, round(len(html)/1024), 'KB')
