/* ==================================================================
   Form coach, part 3: the pose engine, camera, replay and the Coach screen.
   The model runs on this device. Nothing is uploaded.
   ================================================================== */

/* ---------- pose engine (MediaPipe Pose, lite, unpacked from this file) ---------- */
const Engine = {
  pose: null, urls: null, loading: null, mode: false, last: null, idle: 0,
  async gunzip(b64, type) {
    if (!('DecompressionStream' in window)) throw new Error('This browser is too old to unpack the pose model. Update Chrome, Edge or Safari.');
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const ds = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Blob([await new Response(ds).arrayBuffer()], { type });
  },
  load(say) {
    if (this.pose) return Promise.resolve();
    if (this.loading) return this.loading;
    clearTimeout(this.idle);
    this.loading = (async () => {
      const el = document.getElementById('eng');
      if (!this.urls) {
        if (!el || !el.textContent.trim()) throw new Error('The pose model is not included in this copy of Taper.');
        say && say('Unpacking the pose model');
        await new Promise(r => setTimeout(r, 30));
        const map = JSON.parse(el.textContent), urls = {}, T = { js: 'text/javascript', wasm: 'application/wasm' };
        for (const [k, v] of Object.entries(map)) urls[k] = URL.createObjectURL(await this.gunzip(v, T[k.split('.').pop()] || 'application/octet-stream'));
        this.urls = urls;
      }
      if (!window.Pose) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = this.urls['pose.js']; s.onload = res; s.onerror = () => rej(new Error('Could not start the pose model.')); document.head.appendChild(s); });
      say && say('Starting the model');
      const pose = new window.Pose({ locateFile: f => this.urls[f] || f });
      pose.setOptions({ modelComplexity: 0, smoothLandmarks: false, enableSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5, staticImageMode: false });
      pose.onResults(r => { this.last = r.poseLandmarks || null; });
      await pose.initialize();
      this.pose = pose; this.mode = false;
    })().catch(e => { throw new Error(/webgl/i.test(e.message || '') ? 'This device could not start WebGL, which the pose model needs.' : (e.message || 'The pose model failed to start.')); }).finally(() => { this.loading = null; });
    return this.loading;
  },
  async detect(src, staticMode = false) {
    if (!this.pose) return null;
    if (staticMode !== this.mode) { this.pose.setOptions({ staticImageMode: staticMode }); this.mode = staticMode; }
    this.last = null; await this.pose.send({ image: src }); return this.last;
  },
  release() { clearTimeout(this.idle); if (this.pose) { try { this.pose.close(); } catch (e) { /* ignore */ } this.pose = null; } },
  releaseSoon() { clearTimeout(this.idle); this.idle = setTimeout(() => { if (!R) this.release(); }, 45000); }
};
function coachRoute(r) { if (r === 'coach') clearTimeout(Engine.idle); else Engine.releaseSoon(); }

/* ---------- small helpers ---------- */
const nextFrame = v => new Promise(res => { if (v && v.requestVideoFrameCallback) v.requestVideoFrameCallback((n, md) => res(md)); else requestAnimationFrame(() => res(null)); });
function tone(freq, dur = 0.12, vol = 0.2) {
  try {
    timer.ctx = timer.ctx || new (window.AudioContext || window.webkitAudioContext)(); const c = timer.ctx; if (c.state === 'suspended') c.resume();
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(vol, c.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.02);
  } catch (e) { /* audio is optional */ }
}
function speak(text) { if (!S().voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; speechSynthesis.speak(u); } catch (e) { /* optional */ } }
const CUE = { shallow: 'Deeper', almost: 'A bit deeper', lean: 'Chest up', hipsup: 'Chest and hips together', cave: 'Knees out', fast: 'Slow down', partial: 'Full range', stretch: 'Full stretch', swing: 'Stay still', elbow: 'Elbows in', sag: 'Hips up', pike: 'Hips down', squatty: 'Hips back', uneven: 'Even it out' };
const FLAG_NAME = { shallow: 'Shallow', almost: 'Near parallel', lean: 'Forward lean', hipsup: 'Hips first', cave: 'Knee cave', fast: 'Too fast', partial: 'Partial', stretch: 'No full stretch', swing: 'Swinging', elbow: 'Elbow drift', sag: 'Hips sag', pike: 'Hips high', squatty: 'Squatting it', uneven: 'Uneven' };
const dateLabel = k => shortDay(k);

/* ---------- drawing ---------- */
function drawSkeleton(ctx, f, W, H, o = {}) {
  const col = o.color || '#f4efe6', jc = o.joint || '#f08a3c', lw = o.lw || Math.max(2, W / 220);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (o.alpha != null) ctx.globalAlpha = o.alpha; if (o.dash) ctx.setLineDash(o.dash);
  const P = n => { const i = SLOT[n] * 3; return [f.p[i] * W, f.p[i + 1] * H, f.p[i + 2]]; };
  ctx.strokeStyle = col; ctx.lineWidth = lw;
  SKEL.forEach(([a, b]) => { const A = P(a), B = P(b); if (A[2] < 0.35 || B[2] < 0.35) return; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); });
  if (!o.noJoints) { ctx.fillStyle = jc; KEEP.forEach(n => { const A = P(n); if (A[2] < 0.35 || n === 7 || n === 8) return; ctx.beginPath(); ctx.arc(A[0], A[1], lw * 1.35, 0, 6.3); ctx.fill(); }); }
  ctx.restore();
}
function sizeCanvas(cv, w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
function missingJoints(f, c, groups) { const nm = { Hip: 'hips', Kn: 'knees', An: 'feet', Sh: 'shoulders', El: 'elbows', Wr: 'hands' }; return groups.filter(g => vis(f, L[S2(c, g)]) < 0.45).map(g => nm[g]); }

/* ---------- the run overlay: camera, video file or demo ---------- */
let R = null;
const runEl = () => $('#run');
function runShell(title) {
  runEl().innerHTML = `<div class="run-in"><div class="run-top"><div><div class="eyebrow" id="runKind"></div><b id="runTitle">${esc(title)}</b></div><button class="btn icon sm ghost" data-act="runclose" aria-label="Close">${ico('x')}</button></div>
    <div class="run-body" id="runBody"><div class="run-stage"><div class="run-view" id="runView"><video id="runVid" playsinline muted></video><canvas id="runCv"></canvas><div class="hud" id="hud"></div></div></div><div class="run-foot" id="runFoot"></div></div>
    <div class="run-res" id="runRes" hidden></div></div>`;
  runEl().hidden = false; document.body.classList.add('run-open');
}
function setHud(html) { const h = $('#hud'); if (h) h.innerHTML = html; }
function setFoot(html) { const h = $('#runFoot'); if (h) h.innerHTML = html; }
function runError(msg, canVideo = true) {
  setHud(`<div class="hud-msg"><b>${esc(msg)}</b></div>`);
  setFoot(`${canVideo ? `<label class="btn solid" style="cursor:pointer">${ico('upload')} Analyse a video instead<input type="file" accept="video/*" data-chg="coachvideo" hidden></label>` : ''}<button class="btn ghost" data-act="runclose">Close</button>`);
}
async function closeRun(keepEngine = true) {
  if (!R) return; const r = R; R = null; r.alive = false; clearTimeout(r.countT);
  if (r.stream) r.stream.getTracks().forEach(t => t.stop());
  if (r.video) { try { r.video.pause(); } catch (e) { /* ignore */ } r.video.removeAttribute('src'); r.video.srcObject = null; }
  if (r.url) URL.revokeObjectURL(r.url);
  if (r.wake) { try { r.wake.release(); } catch (e) { /* ignore */ } }
  if (r.replay) { r.replay.stop = true; }
  try { speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  runEl().hidden = true; runEl().innerHTML = ''; document.body.classList.remove('run-open'); syncWake();
  if (!keepEngine) Engine.release(); else Engine.releaseSoon();
  if (currentRoute() === 'coach' || currentRoute() === 'train') render();
}
ACT.runclose = () => closeRun();
addEventListener('keydown', e => { if (e.key === 'Escape' && R && !dlg().open) closeRun(); });

function newRun(o) {
  R = { alive: true, mode: o.mode, ex: o.ex, link: o.link || null, frames: [], reps: 0, stage: 'load', ar: 16 / 9, sm: new FrameSmoother(), facing: o.facing || S().camFacing || 'environment', src: o.src || 'live' };
  return R;
}
async function startCoachRun(o) {
  if (R) await closeRun();
  closeDlg();
  const r = newRun(o), cfg = COACH[o.ex];
  runShell(cfg.name); $('#runKind').textContent = o.mode === 'video' ? 'Video analysis' : o.mode === 'demo' ? 'Demo set' : 'Form check';
  r.video = $('#runVid'); r.cv = $('#runCv'); r.vctx = r.cv.getContext('2d');
  setHud(`<div class="hud-msg"><div class="spin"></div><b id="engMsg">Loading the pose model</b><span>Runs on this device. First start takes a few seconds.</span></div>`);
  setFoot(`<button class="btn ghost" data-act="runclose">Cancel</button>`);
  try { await Engine.load(m => { const e = $('#engMsg'); if (e) e.textContent = m; }); } catch (e) { if (R === r) runError(e.message, false); return; }
  if (R !== r) return;
  if (o.mode === 'demo') return runDemo(r);
  if (o.mode === 'video') return runVideo(r, o.file);
  return runCamera(r);
}

/* --- camera --- */
async function runCamera(r) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return runError(window.isSecureContext ? 'This browser has no camera access.' : 'Camera needs a secure page (https). Host Taper on Netlify or GitHub Pages, or analyse a video instead.');
  try {
    r.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: r.facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (e) {
    return runError(e && e.name === 'NotAllowedError' ? 'Camera permission was blocked. Allow it in the browser address bar and try again, or analyse a video.' : e && e.name === 'NotFoundError' ? 'No camera found on this device. You can analyse a video instead.' : 'The camera could not start. Close other apps using it, or analyse a video.');
  }
  if (R !== r) { r.stream.getTracks().forEach(t => t.stop()); return; }
  r.video.srcObject = r.stream; r.mirror = r.facing === 'user'; $('#runView').classList.toggle('mirror', r.mirror);
  try { await r.video.play(); } catch (e) { return runError('The camera preview could not start.'); }
  await new Promise(res => { if (r.video.videoWidth) res(); else r.video.onloadedmetadata = res; });
  r.ar = r.video.videoWidth / r.video.videoHeight; $('#runView').style.setProperty('--ar', r.ar);
  r.stage = 'prep'; r.ok = 0; r.t0 = performance.now();
  if (S().wake && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { if (R === r) r.wake = w; else w.release(); }).catch(() => { /* optional */ });
  prepUi(r); pump(r);
}
function prepUi(r) {
  const cfg = COACH[r.ex];
  setFoot(`<div class="run-tip">${esc(cfg.place)}</div><div class="row gap wrap" style="justify-content:center"><button class="btn accent" data-act="runcount" data-n="5">${ico('play')} Start in 5 seconds</button><button class="btn ghost" data-act="runcount" data-n="0">Start now</button><button class="btn ghost icon" data-act="runflip" aria-label="Switch camera" title="Switch camera">${ico('swap')}</button></div>
    <label class="run-voice"><input type="checkbox" data-chg="voice" ${S().voice ? 'checked' : ''}> Spoken cues</label>`);
  setHud(`<div class="hud-top"><span class="chip" id="hudVis">Looking for you</span></div>`);
}
CHG.voice = (v, el) => { S().voice = el.checked; save(); };
ACT.runflip = async () => { if (!R || R.stage !== 'prep') return; const o = { mode: 'live', ex: R.ex, link: R.link, facing: R.facing === 'user' ? 'environment' : 'user' }; S().camFacing = o.facing; save(); await closeRun(); startCoachRun(o); };
ACT.runcount = d => {
  if (!R) return; const r = R; let n = +d.n;
  if (!n) return beginLive(r);
  r.stage = 'count'; setFoot(`<button class="btn ghost" data-act="runclose">Cancel</button>`);
  const tick = () => { if (R !== r) return; if (n <= 0) return beginLive(r); setHud(`<div class="hud-count">${n}</div><div class="hud-top"><span class="chip">Get in position</span></div>`); tone(n === 1 ? 880 : 520, 0.1); n--; r.countT = setTimeout(tick, 1000); };
  tick();
};
function beginLive(r) {
  r.stage = 'live'; r.frames = []; r.sm = new FrameSmoother(); r.tl0 = performance.now(); r.rf = new RepFinder(COACH[r.ex]); r.lc = null; r.reps = 0; r.lastMove = 0; r.cueMsg = ''; tone(880, 0.25, 0.25); speak('Go');
  liveHud(r); setFoot(`<button class="btn solid" data-act="runstop" style="min-width:55%">Finish set</button>`);
}
ACT.runstop = () => { if (R && R.stage === 'live') finishLive(R); };
function liveHud(r) {
  const cfg = COACH[r.ex];
  setHud(`<div class="hud-top"><span class="chip acc">Recording</span><span class="chip mono" id="hudT">0:00</span></div><div class="hud-reps"><b id="hudN">${r.reps}</b><span>reps</span></div><div class="hud-cue" id="hudCue">${esc(r.cueMsg || cfg.name)}</div>`);
}

/* --- the shared per-frame step --- */
function onRaw(r, raw, t) {
  const cfg = COACH[r.ex];
  if (!raw) { if (r.stage === 'prep') { const e = $('#hudVis'); if (e) { e.textContent = 'I cannot see you'; e.className = 'chip'; } } sizeCanvas(r.cv, r.cv.width || 2, r.cv.height || 2); r.vctx.clearRect(0, 0, r.cv.width, r.cv.height); return; }
  const f = r.sm.push(t, raw); r.cur = f;
  const W = Math.min(960, r.video.videoWidth || 960), H = Math.round(W / r.ar); sizeCanvas(r.cv, W, H); r.vctx.clearRect(0, 0, W, H);
  let col = '#f4efe6';
  if (r.stage === 'prep' || r.stage === 'count') {
    const c = { side: pickSide(f, cfg.groups), ar: r.ar }, miss = missingJoints(f, c, cfg.groups), e = $('#hudVis');
    if (e) { e.textContent = miss.length ? `Show your ${miss.join(', ')}` : 'All joints in view'; e.className = 'chip ' + (miss.length ? '' : 'acc'); }
    col = miss.length ? '#e8b04a' : '#8fd18f';
  }
  drawSkeleton(r.vctx, f, W, H, { color: col });
  if (r.stage === 'live') liveStep(r, f);
}
function liveStep(r, f) {
  const cfg = COACH[r.ex]; f = { t: f.t, p: f.p };
  r.frames.push(f); const i = r.frames.length - 1;
  const te = $('#hudT'); if (te && i % 8 === 0) te.textContent = mmss(f.t);
  if (!r.lc && r.frames.length >= 14) r.lc = ctxFor(r.ex, r.frames, r.ar);
  if (r.lc && usable(f, r.lc, cfg.groups)) {
    const s = jointAngles(f, r.lc)[cfg.sig], done = r.rf.push(i, f.t, s);
    if (r.rf.state === 'move') r.lastMove = f.t;
    if (done) {
      r.reps++; r.lastMove = f.t; const set = analyseSet(r.ex, r.frames, r.ar), rep = set.reps[set.reps.length - 1];
      const bad = rep && rep.flags.sort((a, b) => (b.sev === 'major') - (a.sev === 'major'))[0];
      r.cueMsg = bad ? bad.msg.split('.')[0] : 'Good rep'; const n = $('#hudN'); if (n) n.textContent = r.reps; const c = $('#hudCue'); if (c) { c.textContent = r.cueMsg; c.className = 'hud-cue ' + (bad ? 'bad' : 'good'); }
      tone(bad ? 330 : 740, 0.08); speak(bad ? (CUE[bad.id] || 'Check form') : String(r.reps));
    }
  }
  if (r.reps >= 1 && f.t - r.lastMove > 7) finishLive(r);
  else if (f.t > 240) finishLive(r);
}
async function pump(r) {
  while (R === r && r.alive && (r.stage === 'prep' || r.stage === 'count' || r.stage === 'live')) {
    await nextFrame(r.video); if (R !== r) break;
    if (r.video.readyState < 2) continue;
    try { const raw = await Engine.detect(r.video, false); if (R !== r) break; onRaw(r, raw, r.stage === 'live' ? (performance.now() - r.tl0) / 1000 : (performance.now() - r.t0) / 1000); }
    catch (e) { if (R === r) { runError('The pose model stopped. Close and try again.'); } break; }
  }
}
function finishLive(r) {
  if (r.stage === 'done') return; r.stage = 'done'; tone(520, 0.2); speak(`Set complete. ${r.reps} reps.`);
  if (r.stream) r.stream.getTracks().forEach(t => t.stop());
  showResult(r, r.frames, { src: 'live' });
}

/* --- video file --- */
async function runVideo(r, file) {
  r.mode = 'video'; r.url = URL.createObjectURL(file); const v = r.video; v.src = r.url; v.muted = true; v.playsInline = true;
  try { await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('bad')); }); }
  catch (e) { return runError('That video could not be opened. Try an MP4 recorded on your phone.', false); }
  if (R !== r) return;
  if (!v.videoWidth) return runError('That file has no video picture.', false);
  r.ar = v.videoWidth / v.videoHeight; $('#runView').style.setProperty('--ar', r.ar); r.stage = 'live'; r.frames = []; r.sm = new FrameSmoother(); r.dur = v.duration || 0;
  if (r.dur > 600) return runError('That video is over 10 minutes. Trim it to the set.', false);
  setHud(`<div class="hud-top"><span class="chip acc">Analysing</span><span class="chip mono" id="hudT">0%</span></div><div class="vbar"><i id="vbar"></i></div>`);
  setFoot(`<div class="row gap wrap" style="justify-content:center"><button class="btn ghost" data-act="runclose">Cancel</button></div><div class="run-tip">Each frame is checked on this device. A 30 second set takes about 30 seconds.</div>`);
  v.playbackRate = r.dur > 90 ? 2 : 1; try { await v.play(); } catch (e) { return runError('The browser would not play that video.', false); }
  let n = 0; const ended = new Promise(res => v.addEventListener('ended', () => res('end'), { once: true })), nap = ms => new Promise(res => setTimeout(() => res('nap'), ms));
  while (R === r && !v.ended) {
    const md = await Promise.race([nextFrame(v), ended, nap(1500)]); if (R !== r) return;
    if (md === 'end' || (md === 'nap' && (v.ended || v.paused))) break; if (md === 'nap') continue;
    const t = md && md.mediaTime != null ? md.mediaTime : v.currentTime;
    try { const raw = await Engine.detect(v, false); if (R !== r) return; videoFrame(r, raw, t); } catch (e) { return runError('The pose model stopped. Try the clip again.', false); }
    if (++n % 6 === 0) { const p = r.dur ? Math.min(100, Math.round(t / r.dur * 100)) : 0, e = $('#hudT'); if (e) e.textContent = p + '%'; const b = $('#vbar'); if (b) b.style.width = p + '%'; }
  }
  if (R === r) { r.stage = 'done'; showResult(r, r.frames, { src: 'video' }); }
}
function videoFrame(r, raw, t) {
  if (!raw) return; const f = r.sm.push(t, raw); const W = Math.min(960, r.video.videoWidth), H = Math.round(W / r.ar); sizeCanvas(r.cv, W, H); r.vctx.clearRect(0, 0, W, H);
  drawSkeleton(r.vctx, f, W, H); r.frames.push({ t: f.t, p: f.p });
}

/* --- demo: a simulated lifter through the same analysis --- */
async function runDemo(r) {
  r.ar = 16 / 9; r.src = 'demo'; $('#runView').style.setProperty('--ar', r.ar); r.video.hidden = true;
  const per = i => ({ depth: i < 4 ? 1 : 0.62, lean: i === 2 ? 0.75 : 0, slow: i === 3 ? 0.18 : 1 });
  const frames = simSet(r.ex, { reps: r.ex === 'pushup' ? 6 : 6, ar: r.ar, per });
  r.stage = 'live'; r.frames = []; setHud(`<div class="hud-top"><span class="chip acc">Demo lifter</span></div><div class="hud-reps"><b id="hudN">0</b><span>reps</span></div>`);
  setFoot(`<button class="btn ghost" data-act="runclose">Cancel</button>`);
  const W = 960, H = Math.round(W / r.ar); sizeCanvas(r.cv, W, H); const rf = new RepFinder(COACH[r.ex]); let lc = null;
  for (let i = 0; i < frames.length && R === r; i++) {
    const f = frames[i]; r.frames.push(f); r.vctx.clearRect(0, 0, W, H); drawSkeleton(r.vctx, f, W, H);
    if (!lc && i > 14) lc = ctxFor(r.ex, r.frames, r.ar); if (lc) { const s = jointAngles(f, lc)[COACH[r.ex].sig]; if (rf.push(i, f.t, s)) { r.reps++; const n = $('#hudN'); if (n) n.textContent = r.reps; } }
    if (i % 2 === 0) await new Promise(res => setTimeout(res, 18));
  }
  if (R === r) { r.stage = 'done'; showResult(r, frames, { src: 'demo' }); }
}

/* ---------- results, saving and replay ---------- */
function topFlags(set) { const c = {}; set.reps.forEach(r => r.flags.forEach(f => { c[f.id] = c[f.id] || { id: f.id, msg: f.msg, n: 0 }; c[f.id].n++; })); return Object.values(c).sort((a, b) => b.n - a.n).slice(0, 3); }
async function saveSet(set, frames, meta) {
  const id = uid(), rec = { id, d: today(), ts: Date.now(), ex: set.ex, view: set.view, reps: set.reps.length, score: set.score, secs: set.secs, q: set.quality, ar: set.ar, src: meta.src, top: topFlags(set), notes: set.notes.slice(0, 4), rs: set.reps.map(r => r.score), lib: meta.lib || '' };
  db.formSets = db.formSets || []; db.formSets.push(rec);
  if (db.formSets.length > 400) { const old = db.formSets.shift(); try { await idb.cdel(old.id); } catch (e) { /* ignore */ } }
  try { await idb.cput(id, packFrames(frames)); rec.hasFrames = true; } catch (e) { rec.hasFrames = false; toast('Saved the result, but not the replay (browser storage is full)'); }
  save(); return rec;
}
async function showResult(r, frames, meta) {
  const set = analyseSet(r.ex, frames, r.ar); let rec = null;
  const link = r.link;
  if (meta.src !== 'demo' && set.reps.length) { rec = await saveSet(set, frames, { src: meta.src, lib: link ? link.lib : '' }); if (link) { const e = findEntry(link.entryId); if (e) { e.form = { id: rec.id, score: set.score, reps: set.reps.length }; save(); } } }
  if (R !== r) return;
  renderResult(r.ex, set, frames, { rec, link, src: meta.src, runRef: r });
}
function scoreWord(s) { return s >= 90 ? 'Clean' : s >= 75 ? 'Solid' : s >= 55 ? 'Needs work' : 'Rework this'; }
function renderResult(ex, set, frames, o) {
  if (!R) { R = newRun({ mode: 'view', ex }); runShell(COACH[ex].name); R.alive = true; }
  const r = R; r.stage = 'result'; if (r.stream) r.stream.getTracks().forEach(t => t.stop());
  $('#runBody').hidden = true; const box = $('#runRes'); box.hidden = false; $('#runKind').textContent = o.src === 'demo' ? 'Demo set' : 'Form result';
  const cfg = COACH[ex], n = set.reps.length, best = n ? set.reps.reduce((a, x) => x.score > a.score ? x : a, set.reps[0]) : null;
  const metric = rp => ex === 'squat' ? `${rp.m.min}° knee` : ex === 'hinge' ? `${rp.m.hip}° hip` : ex === 'pushup' ? `${rp.m.min}° elbow` : `${rp.m.min}° elbow`;
  box.innerHTML = `<div class="res-head"><div><div class="eyebrow">${esc(cfg.name)} &middot; ${set.view === 'unknown' ? 'view unknown' : set.view + ' view'}${o.rec ? ' &middot; saved' : ''}</div>
      <div class="res-score"><b>${n ? set.score : '-'}</b><span>${n ? scoreWord(set.score) : 'No reps found'}</span></div></div>
      <div class="stat-row res-stats"><div class="stat"><span class="label">Reps</span><div class="v">${n}</div></div><div class="stat"><span class="label">Time</span><div class="v">${fmtN(set.secs, 0)}<small>s</small></div></div><div class="stat"><span class="label">Tracking</span><div class="v">${Math.round(set.quality * 100)}<small>%</small></div></div></div></div>
    <div class="replay"><canvas id="rpCv"></canvas><div class="rp-bar"><button class="btn sm solid" id="rpPlay" data-act="rpplay" aria-label="Play or pause">${ico('play')}</button><input type="range" id="rpSeek" min="0" max="1000" value="0" aria-label="Replay position" data-inp="rpseek"><select class="inp sm" id="rpSpeed" data-chg="rpspeed" aria-label="Replay speed"><option value="0.25">0.25x</option><option value="0.5" selected>0.5x</option><option value="1">1x</option></select></div>
      ${n ? `<div class="rp-reps" role="group" aria-label="Jump to a rep">${set.reps.map((rp, i) => `<button class="chip ${rp.flags.length ? '' : 'acc'}" data-act="rprep" data-i="${i}">Rep ${i + 1}</button>`).join('')}<label class="rp-ghost"><input type="checkbox" id="rpGhost" data-chg="rpghost" checked> Compare with best rep</label></div>` : ''}</div>
    <div class="res-notes"><div class="label" style="margin-bottom:8px">What I saw</div><ul class="bullets">${set.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${set.quality < 0.6 || set.view === 'angled' ? '' : ''}</div>
    ${n ? `<div class="reps-table"><div class="rt-h"><span>Rep</span><span>Range</span><span>Down / up</span><span>Score</span></div>${set.reps.map((rp, i) => `<button class="rt-r" data-act="rprep" data-i="${i}"><span class="mono">${i + 1}${rp === best && n > 2 ? ' *' : ''}</span><span class="mono">${metric(rp)}</span><span class="mono">${fmtN(rp.t1 - rp.t0, 1)}s</span><span class="mono"><b class="sc ${rp.score >= 85 ? 'g' : rp.score >= 60 ? 'w' : 'b'}">${rp.score}</b></span>${rp.flags.length ? `<span class="rt-f">${rp.flags.map(f => `<i class="fl ${f.sev}">${esc(FLAG_NAME[f.id] || f.id)}</i>`).join('')}</span>` : ''}</button>`).join('')}</div>` : ''}
    <div class="res-foot">${o.link && n ? `<button class="btn accent" data-act="usereps" data-n="${n}">Use ${n} reps in my log</button>` : ''}<button class="btn solid" data-act="runagain" data-ex="${ex}">Film another set</button>${o.rec ? `<button class="btn ghost" data-act="delform" data-id="${o.rec.id}" data-close="1">Delete this set</button>` : ''}<button class="btn ghost" data-act="runclose">Done</button></div>
    <p class="note" style="margin:14px 0 0">Camera angle, lighting and clothing change what a 2D camera can see. Use this as a second pair of eyes, not a verdict. Pain or a sharp pinch means stop, whatever the score says.</p>`;
  startReplay(r, set, frames);
  r.res = { ex, set, frames, o };
}
ACT.runagain = d => { const ex = d.ex, link = R && R.res && R.res.o.link, src = R && R.res && R.res.o.src; closeRun().then(() => { if (src === 'demo') startCoachRun({ mode: 'demo', ex }); else formSetup(ex, link); }); };
ACT.usereps = d => {
  const r = R; if (!r || !r.link) return; const e = findEntry(r.link.entryId); if (!e) { toast('That exercise is no longer in your session'); return; }
  const s = e.sets.find(x => !x.done); if (!s) { toast('All sets are already ticked'); return; }
  s.r = String(d.n); s.done = true; save(); toast(`Set logged: ${d.n} reps`); closeRun().then(() => { if (currentRoute() === 'train') render(); });
};

/* replay engine: draws the skeleton from stored frames, optionally with the best rep as a ghost */
function startReplay(r, set, frames) {
  const cv = $('#rpCv'), ctx = cv.getContext('2d'), W = 960, H = Math.round(W / set.ar); cv.width = W; cv.height = H;
  const rp = { frames, set, t: frames.length ? frames[0].t : 0, t0: frames.length ? frames[0].t : 0, t1: frames.length ? frames[frames.length - 1].t : 1, playing: false, speed: 0.5, sel: -1, lo: 0, hi: 0, stop: false, ghost: true, last: 0 };
  r.replay = rp; rp.lo = rp.t0; rp.hi = rp.t1;
  const best = set.reps.length > 1 ? set.reps.reduce((a, x) => x.score > a.score ? x : a, set.reps[0]) : null; rp.best = best;
  const at = t => { let lo = 0, hi = frames.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (frames[m].t < t) lo = m + 1; else hi = m; } return frames[lo]; };
  const cfgSig = COACH[set.ex].sig, c = { side: set.side, ar: set.ar };
  rp.draw = () => {
    if (!frames.length) { ctx.fillStyle = '#14130f'; ctx.fillRect(0, 0, W, H); return; }
    ctx.fillStyle = '#14130f'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(244,239,230,.08)'; ctx.lineWidth = 1; for (let x = 0; x <= W; x += W / 8) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    const f = at(rp.t), rep = rp.sel >= 0 ? set.reps[rp.sel] : set.reps.find(x => rp.t >= x.t0 && rp.t <= x.t1);
    if (rp.ghost && best && rep && rep !== best) { const u = clamp((rp.t - rep.t0) / (rep.t1 - rep.t0 || 1), 0, 1), g = at(best.t0 + u * (best.t1 - best.t0)); drawSkeleton(ctx, g, W, H, { color: '#f08a3c', alpha: 0.5, dash: [8, 7], noJoints: true, lw: 3 }); }
    drawSkeleton(ctx, f, W, H, { color: rep && rep.flags.some(x => x.sev === 'major') ? '#ff8a6b' : '#f4efe6', joint: '#f08a3c' });
    const a = jointAngles(f, c)[cfgSig], jn = cfgSig === 'knee' ? 'Kn' : cfgSig === 'hip' ? 'Hip' : 'El', P = pt(f, L[S2(c, jn)], 1);
    const x = f.p[SLOT[L[S2(c, jn)]] * 3] * W, y = f.p[SLOT[L[S2(c, jn)]] * 3 + 1] * H; void P;
    ctx.font = '600 22px Geist Mono, monospace'; ctx.fillStyle = '#f4efe6'; ctx.fillText(Math.round(a) + '°', clamp(x + 16, 4, W - 70), clamp(y - 12, 24, H - 8));
    ctx.font = '500 18px Geist Mono, monospace'; ctx.fillStyle = 'rgba(244,239,230,.65)'; ctx.fillText(rep ? `rep ${set.reps.indexOf(rep) + 1}${rep.flags.length ? ' / ' + rep.flags.map(x => FLAG_NAME[x.id] || x.id).join(', ') : ''}` : 'between reps', 14, 28);
    const sk = $('#rpSeek'); if (sk && !rp.seeking) sk.value = Math.round((rp.t - rp.lo) / ((rp.hi - rp.lo) || 1) * 1000);
  };
  const loop = ts => {
    if (rp.stop || R !== r) return;
    if (rp.playing) { const dt = rp.last ? (ts - rp.last) / 1000 : 0; rp.t += dt * rp.speed; if (rp.t >= rp.hi) { if (rp.sel >= 0) rp.t = rp.lo; else { rp.t = rp.lo; rp.playing = false; const b = $('#rpPlay'); if (b) b.innerHTML = ico('play'); } } rp.draw(); }
    rp.last = ts; requestAnimationFrame(loop);
  };
  rp.draw(); requestAnimationFrame(loop);
}
ACT.rpplay = () => { const rp = R && R.replay; if (!rp) return; rp.playing = !rp.playing; rp.last = 0; if (rp.playing && rp.t >= rp.hi - 0.05) rp.t = rp.lo; $('#rpPlay').innerHTML = ico(rp.playing ? 'minus' : 'play'); };
ACT.rprep = d => { const rp = R && R.replay; if (!rp) return; const i = +d.i, rep = rp.set.reps[i]; rp.sel = rp.sel === i ? -1 : i; if (rp.sel >= 0) { rp.lo = rep.t0 - 0.2; rp.hi = rep.t1 + 0.2; rp.t = rp.lo; rp.playing = true; rp.speed = +$('#rpSpeed').value; $('#rpPlay').innerHTML = ico('minus'); } else { rp.lo = rp.t0; rp.hi = rp.t1; rp.t = rp.t0; } rp.last = 0; rp.draw(); $$('.rt-r').forEach((b, k) => b.classList.toggle('on', k === rp.sel)); };
INP.rpseek = v => { const rp = R && R.replay; if (!rp) return; rp.seeking = true; rp.t = rp.lo + (+v / 1000) * (rp.hi - rp.lo); rp.draw(); clearTimeout(rp.sk); rp.sk = setTimeout(() => { rp.seeking = false; }, 400); };
CHG.rpspeed = v => { const rp = R && R.replay; if (rp) rp.speed = +v; };
CHG.rpghost = (v, el) => { const rp = R && R.replay; if (rp) { rp.ghost = el.checked; rp.draw(); } };

/* ---------- coach screen: form check ---------- */
function exTabs() { return COACH_ORDER.map(k => `<button class="chip ${ui.coachEx === k ? 'on' : ''}" data-act="coachex" data-k="${k}" aria-pressed="${ui.coachEx === k}">${esc(COACH[k].name)}</button>`).join(''); }
ACT.coachex = d => { ui.coachEx = d.k; render(); };
ACT.coachtab = d => { ui.coachTab = d.t; render(); };
function placementSvg(ex) {
  const side = '<svg class="place" viewBox="0 0 320 150" role="img" aria-label="Phone placement"><rect x="1" y="1" width="318" height="148" rx="8" class="pl-bg"/><path d="M20 128h280" class="pl-g"/><g class="pl-body"><circle cx="86" cy="42" r="9"/><path d="M86 52v38l-14 30M86 90l16 30M86 60l-14 22M86 60l16 16"/></g><g class="pl-ph"><rect x="262" y="86" width="14" height="28" rx="3"/><path d="M262 100h-6" /></g><path d="M112 100h140" class="pl-arrow"/><text x="182" y="92" text-anchor="middle" class="pl-t">2 to 3 m</text><text x="269" y="132" text-anchor="middle" class="pl-t">phone</text><text x="86" y="142" text-anchor="middle" class="pl-t">side-on</text></svg>';
  void ex; return side;
}
function formSetup(ex, link) {
  const cfg = COACH[ex];
  openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">${esc(cfg.name)}</h3>${closeBtn}</div>
    ${placementSvg(ex)}<p style="margin:10px 0 4px">${esc(cfg.place)}</p>
    <ul class="bullets note" style="margin:8px 0 16px"><li>Wear fitted clothes so your joints are visible.</li><li>Good light, plain background if you can.</li><li>Do 5 to 10 reps in one go. Rest between sets, then film again.</li></ul>
    <div class="stack" style="gap:10px"><button class="btn accent block" data-act="runlive" data-ex="${ex}">${ico('camera')} Use the camera now</button>
      <label class="btn solid block" style="cursor:pointer">${ico('upload')} Analyse a video I recorded<input type="file" accept="video/*" data-chg="coachvideo" data-ex="${ex}" hidden></label>
      <button class="btn ghost block" data-act="rundemo" data-ex="${ex}">Watch a demo set (no camera)</button></div>`, 'small');
  ui.setupLink = link || null; ui.setupEx = ex;
}
ACT.formsetup = d => formSetup(d.ex || ui.coachEx || 'squat', null);
ACT.runlive = d => startCoachRun({ mode: 'live', ex: d.ex, link: ui.setupLink });
ACT.rundemo = d => startCoachRun({ mode: 'demo', ex: d.ex });
CHG.coachvideo = (v, el) => { const f = el.files && el.files[0]; if (!f) return; const ex = el.dataset.ex || ui.setupEx || (R && R.ex) || 'squat'; if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name)) { toast('Choose a video file'); return; } const link = ui.setupLink; (R ? closeRun() : Promise.resolve()).then(() => startCoachRun({ mode: 'video', ex, file: f, link })); };
ACT.formcheck = d => { const key = coachFor(d.lib); if (!key) return; formSetup(key, { entryId: d.e, lib: d.lib }); };

function formHistory() {
  const list = (db.formSets || []).slice().sort((a, b) => b.ts - a.ts);
  if (!list.length) return `<div class="empty"><b>No sets checked yet.</b>Film one set and it appears here with a score and a replay you can scrub through.</div>`;
  return list.slice(0, 30).map(s => `<div class="hist-row"><button class="hr-main" data-act="formopen" data-id="${s.id}"><span class="mono note">${dateLabel(s.d)}</span><span><b>${esc(COACH[s.ex] ? COACH[s.ex].name : s.ex)}</b><span class="note" style="display:block">${s.reps} reps${s.top && s.top[0] ? ' &middot; ' + esc((FLAG_NAME[s.top[0].id] || s.top[0].id)) + ' x' + s.top[0].n : ' &middot; no flags'}</span></span><span class="sc ${s.score >= 85 ? 'g' : s.score >= 60 ? 'w' : 'b'} mono"><b>${s.score}</b></span></button><button class="btn icon sm ghost" data-act="delform" data-id="${s.id}" aria-label="Delete this set">${ico('trash')}</button></div>`).join('');
}
function formTrend() {
  const pts = (db.formSets || []).filter(s => !s.demo && s.reps > 0 && (!ui.coachEx || s.ex === ui.coachEx)).sort((a, b) => a.ts - b.ts);
  if (pts.length < 2) return `<div class="empty"><b>${pts.length ? '1 set' : 'No sets'} for ${esc(COACH[ui.coachEx].name.toLowerCase())}.</b>Score trend shows after two checked sets.</div>`;
  return lineChart({ series: [{ pts: pts.map(s => [s.ts, s.score]), cls: 'acc', dots: true }], ymin: 0, ymax: 100, yPad: 0, xTicks: pts.filter((_, i) => i % Math.ceil(pts.length / 5) === 0).map(s => [s.ts, dt(s.d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]), ylabel: v => fmtN(v, 0) });
}
ACT.formopen = async d => {
  const rec = (db.formSets || []).find(s => s.id === d.id); if (!rec) return;
  let frames = [];
  try { const b = await idb.cget(rec.id); if (b) frames = unpackFrames(b); } catch (e) { /* ignore */ }
  if (!frames.length) { toast('The replay for this set is no longer stored'); return; }
  const set = analyseSet(rec.ex, frames, rec.ar || 16 / 9);
  if (R) await closeRun(); renderResult(rec.ex, set, frames, { rec: null, link: null, src: rec.src });
  R.res.o.rec = rec; const hd = $('#runRes .eyebrow'); if (hd) hd.textContent = `${COACH[rec.ex].name} \u00b7 ${shortDay(rec.d)}`;
};
ACT.delform = d => confirmDlg('Delete this checked set and its replay?', 'Delete', async () => {
  db.formSets = (db.formSets || []).filter(s => s.id !== d.id); db.sessions.forEach(s => s.entries.forEach(e => { if (e.form && e.form.id === d.id) delete e.form; })); if (db.active) db.active.entries.forEach(e => { if (e.form && e.form.id === d.id) delete e.form; });
  try { await idb.cdel(d.id); } catch (e) { /* ignore */ } save(); if (d.close) await closeRun(); render();
}, true);

function formTab() {
  const ex = ui.coachEx = ui.coachEx || 'squat', cfg = COACH[ex];
  return `<div class="grid g-main"><div class="stack">
    <div class="card"><div class="card-h"><span>Choose the lift</span></div><div class="row wrap gap">${exTabs()}</div>
      <div class="coach-cta"><div>${placementSvg(ex)}</div><div><h3 class="sub" style="font-size:30px;margin:0 0 6px">${esc(cfg.name)}</h3><p class="note" style="margin:0 0 14px">${esc(cfg.place)}</p>
        <div class="stack" style="gap:10px"><button class="btn accent" data-act="runlive" data-ex="${ex}">${ico('camera')} Film a set</button><label class="btn solid" style="cursor:pointer">${ico('upload')} Analyse a video<input type="file" accept="video/*" data-chg="coachvideo" data-ex="${ex}" hidden></label><button class="btn ghost" data-act="rundemo" data-ex="${ex}">Watch a demo set</button></div></div></div></div>
    <div class="card"><div class="card-h"><span>Recent sets</span><span class="mono">${(db.formSets || []).length}</span></div>${formHistory()}</div></div>
    <div class="stack"><div class="card"><div class="card-h"><span>Form score, ${esc(cfg.name.toLowerCase())}</span></div>${formTrend()}<p class="note" style="margin-top:8px">100 minus points for each flag on each rep. It rewards clean, controlled reps, not heavy ones.</p></div>
      <div class="card flat"><div class="card-h"><span>What it can and cannot see</span></div><ul class="bullets note"><li>It measures angles, depth, tempo, sway and symmetry from one camera.</li><li>It cannot see a rounding spine under load or judge if a weight is too heavy.</li><li>It is most accurate side-on, full body in frame, in good light.</li><li>Everything is computed on your device. No video is uploaded or stored: only the skeleton points.</li></ul></div></div></div>`;
}

/* ---------- posture check ---------- */
function postureOverlay(canvasEl, raw, ar, view, m) {
  const W = canvasEl.width, H = canvasEl.height, ctx = canvasEl.getContext('2d');
  const f = { t: 0, p: [] }; KEEP.forEach(n => f.p.push(raw[n].x, raw[n].y, raw[n].visibility ?? 0));
  drawSkeleton(ctx, f, W, H, { color: 'rgba(244,239,230,.9)', lw: Math.max(2, W / 260) });
  ctx.save(); ctx.strokeStyle = '#f08a3c'; ctx.lineWidth = Math.max(2, W / 300); ctx.setLineDash([10, 8]);
  const X = n => raw[n].x * W, Y = n => raw[n].y * H;
  if (view === 'side' && m.dir) { const side = (raw[11].visibility + raw[23].visibility >= raw[12].visibility + raw[24].visibility) ? 27 : 28; ctx.beginPath(); ctx.moveTo(X(side), H * 0.04); ctx.lineTo(X(side), H * 0.98); ctx.stroke(); }
  if (view === 'front') { const mx = (X(11) + X(12)) / 2; ctx.beginPath(); ctx.moveTo(mx, H * 0.04); ctx.lineTo(mx, H * 0.98); ctx.stroke(); [[11, 12], [23, 24]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(X(a) - 30, Y(a)); ctx.lineTo(X(b) + 30, Y(b)); ctx.stroke(); }); }
  ctx.restore();
}
async function postureFromImage(img, view, say) {
  say && say('Loading the pose model'); await Engine.load(say);
  const sc = Math.min(1, 1280 / Math.max(img.width || img.videoWidth, img.height || img.videoHeight)), w = Math.round((img.width || img.videoWidth) * sc), h = Math.round((img.height || img.videoHeight) * sc);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h);
  say && say('Reading your posture');
  let raw = await Engine.detect(cv, true); if (!raw) raw = await Engine.detect(cv, true);
  if (!raw) return { cv, none: true };
  return { cv, raw, ar: w / h, res: postureMetrics(view, raw, w / h) };
}
function showPosture(p, view, fromCam) {
  if (!R) { R = newRun({ mode: 'posture', ex: 'squat' }); runShell('Posture check'); }
  const r = R; r.stage = 'result'; $('#runBody').hidden = true; const box = $('#runRes'); box.hidden = false; $('#runKind').textContent = 'Posture check'; r.postureRes = p;
  if (p.none) { box.innerHTML = `<div class="res-head"><div><div class="eyebrow">Posture check</div><div class="res-score"><b>-</b><span>I could not find a body</span></div></div></div><p style="max-width:56ch">Stand where the whole body is in frame, in good light, then try again.</p><div class="res-foot"><button class="btn solid" data-act="runclose">Close</button></div>`; return; }
  const res = p.res; const cv = p.cv; const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; out.getContext('2d').drawImage(cv, 0, 0); postureOverlay(out, p.raw, p.ar, view, res.m); p.out = out;
  box.innerHTML = `<div class="res-head"><div><div class="eyebrow">${view === 'front' ? 'Front' : 'Side'} view &middot; ${shortDay(today())}</div><div class="res-score" style="font-size:40px"><span>${res.ok ? 'Posture markers' : 'Not fully in frame'}</span></div></div></div>
    <div class="post-grid"><div class="post-photo"><canvas id="pOut"></canvas></div><div class="post-items">${res.ok ? res.items.map(it => `<div class="pi ${it.lvl}"><div class="row between"><b>${esc(it.label)}</b><span class="mono pv">${esc(it.val)}</span></div><div class="note">${esc(it.note)}</div></div>`).join('') : '<div class="callout"><b>I could not see your whole body.</b> I will not guess: numbers from hidden joints would be wrong. Step back until your head to feet fit in the frame, in good light, then retake.</div>'}</div></div>
    <p class="note" style="margin:12px 0 0">These are markers from one 2D photo. Compare only with photos taken the same way: same spot, same distance, camera at chest height, same time of day.</p>
    <div class="res-foot">${res.ok ? `<button class="btn accent" data-act="postsave" data-view="${view}">Save to my progress</button>` : ''}<button class="btn ${res.ok ? 'ghost' : 'accent'}" data-act="postagain" data-view="${view}">Retake</button><button class="btn ghost" data-act="runclose">Close</button></div>`;
  const dst = $('#pOut'); dst.width = out.width; dst.height = out.height; dst.getContext('2d').drawImage(out, 0, 0); void fromCam;
}
ACT.postsave = async d => {
  const r = R; if (!r || !r.postureRes || !r.postureRes.res) return; const p = r.postureRes, id = uid(), pid = 'ph' + id;
  try { const t = document.createElement('canvas'), sc = Math.min(1, 720 / Math.max(p.out.width, p.out.height)); t.width = Math.round(p.out.width * sc); t.height = Math.round(p.out.height * sc); t.getContext('2d').drawImage(p.out, 0, 0, t.width, t.height); await idb.put(pid, t.toDataURL('image/jpeg', 0.75)); } catch (e) { /* photo optional */ }
  db.posture = db.posture || []; db.posture.push({ id, d: today(), view: d.view, m: p.res.m, ok: p.res.ok, photo: pid }); save(); toast('Saved'); closeRun();
};
ACT.postagain = d => { closeRun().then(() => postureStart(d.view)); };
function postureStart(view) {
  openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">${view === 'front' ? 'Front' : 'Side'} posture photo</h3>${closeBtn}</div>
    <ul class="bullets" style="margin:6px 0 16px"><li>Phone at chest height, 2.5 to 3 metres away, leaning on something steady.</li><li>Whole body in frame, feet included. Fitted clothes, shoes off.</li><li>${view === 'front' ? 'Face the phone, arms relaxed at your sides, look straight ahead.' : 'Stand side-on, arms relaxed, look straight ahead. Same side each time.'}</li><li>Same spot and time of day each week.</li></ul>
    <div class="stack" style="gap:10px"><button class="btn accent block" data-act="postcam" data-view="${view}">${ico('camera')} Take it with a 10 second timer</button><label class="btn solid block" style="cursor:pointer">${ico('upload')} Choose a photo<input type="file" accept="image/*" data-chg="postfile" data-view="${view}" hidden></label></div>`, 'small');
}
ACT.postureStart = d => postureStart(d.view);
CHG.postfile = async (v, el) => {
  const f = el.files && el.files[0]; if (!f) return; const view = el.dataset.view; closeDlg(); if (R) await closeRun();
  R = newRun({ mode: 'posture', ex: 'squat' }); runShell('Posture check'); $('#runKind').textContent = 'Posture check';
  setHud(`<div class="hud-msg"><div class="spin"></div><b id="engMsg">Opening the photo</b></div>`); setFoot(`<button class="btn ghost" data-act="runclose">Cancel</button>`);
  const r = R, url = URL.createObjectURL(f);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That image could not be opened.')); i.src = url; });
    const p = await postureFromImage(img, view, m => { const e = $('#engMsg'); if (e) e.textContent = m; }); if (R !== r) return; showPosture(p, view, false);
  } catch (e) { if (R === r) runError(e.message || 'Could not read that photo.', false); } finally { URL.revokeObjectURL(url); }
};
ACT.postcam = async d => {
  const view = d.view; closeDlg(); if (R) await closeRun();
  const r = newRun({ mode: 'posture', ex: 'squat' }); runShell('Posture check'); $('#runKind').textContent = 'Posture check'; r.video = $('#runVid'); r.cv = $('#runCv'); r.vctx = r.cv.getContext('2d'); r.stage = 'prep';
  setHud(`<div class="hud-msg"><div class="spin"></div><b id="engMsg">Loading the pose model</b></div>`); setFoot(`<button class="btn ghost" data-act="runclose">Cancel</button>`);
  try { await Engine.load(m => { const e = $('#engMsg'); if (e) e.textContent = m; }); } catch (e) { if (R === r) runError(e.message, false); return; }
  if (R !== r) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return runError(window.isSecureContext ? 'This browser has no camera access.' : 'Camera needs a secure page (https). Choose a photo instead.', false);
  try { r.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }); } catch (e) { return runError('The camera was blocked or is busy. Choose a photo instead.', false); }
  if (R !== r) { r.stream.getTracks().forEach(t => t.stop()); return; }
  r.video.srcObject = r.stream; await r.video.play(); r.ar = r.video.videoWidth / r.video.videoHeight; $('#runView').style.setProperty('--ar', r.ar); $('#runView').classList.add('mirror'); r.t0 = performance.now();
  setHud(`<div class="outline" aria-hidden="true"><svg viewBox="0 0 100 160"><circle cx="50" cy="20" r="9"/><path d="M50 30v52M50 40l-22 30M50 40l22 30M50 82l-14 62M50 82l14 62"/></svg></div><div class="hud-top"><span class="chip" id="hudVis">Line yourself up with the outline</span></div>`);
  setFoot(`<div class="run-tip">Lean the phone on something at chest height. Step back until your whole body fits.</div><div class="row gap wrap" style="justify-content:center"><button class="btn accent" data-act="postgo" data-view="${view}">Start 10 second timer</button><button class="btn ghost" data-act="runclose">Cancel</button></div>`);
  r.stage = 'prep'; r.postView = view; r.ex = 'squat'; pumpPosture(r);
};
async function pumpPosture(r) {
  while (R === r && r.stage === 'prep') { await nextFrame(r.video); if (R !== r || r.stage !== 'prep') break; try { const raw = await Engine.detect(r.video, false); if (R !== r) break; const W = Math.min(960, r.video.videoWidth), H = Math.round(W / r.ar); sizeCanvas(r.cv, W, H); r.vctx.clearRect(0, 0, W, H); if (raw) { const f = r.sm.push((performance.now() - r.t0) / 1000, raw), ok = [11, 12, 23, 24, 27, 28].every(n => raw[n].visibility > 0.5); drawSkeleton(r.vctx, f, W, H, { color: ok ? '#8fd18f' : '#e8b04a' }); const e = $('#hudVis'); if (e) { e.textContent = ok ? 'Whole body in view' : 'Step back so your feet show'; e.className = 'chip ' + (ok ? 'acc' : ''); } } } catch (e) { break; } }
}
ACT.postgo = d => {
  const r = R; if (!r || r.stage !== 'prep') return; r.stage = 'count'; let n = 10; setFoot(`<button class="btn ghost" data-act="runclose">Cancel</button>`);
  const tick = async () => { if (R !== r) return; if (n <= 0) { setHud(''); tone(990, 0.2); try { const cv = document.createElement('canvas'); cv.width = r.video.videoWidth; cv.height = r.video.videoHeight; cv.getContext('2d').drawImage(r.video, 0, 0); r.stream.getTracks().forEach(t => t.stop()); const mir = document.createElement('canvas'); mir.width = cv.width; mir.height = cv.height; const c2 = mir.getContext('2d'); c2.translate(cv.width, 0); c2.scale(-1, 1); c2.drawImage(cv, 0, 0); const p = await postureFromImage(mir, d.view, null); if (R !== r) return; showPosture(p, d.view, true); } catch (e) { if (R === r) runError('Could not read that picture. Try again.', false); } return; }
    setHud(`<div class="hud-count">${n}</div><div class="hud-top"><span class="chip">Stand tall, relax</span></div>`); if (n <= 3) tone(600, 0.08); n--; r.countT = setTimeout(tick, 1000); };
  tick();
};

function postureTab() {
  const view = ui.postView = ui.postView || 'side';
  const list = (db.posture || []).filter(p => p.view === view).sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id));
  const key = view === 'side' ? 'fwdHead' : 'shTilt', lab = view === 'side' ? 'Forward head angle (degrees, lower is better)' : 'Shoulder tilt (degrees, lower is better)';
  const pts = list.filter(p => p.m && p.m[key] != null).map(p => [dt(p.d).getTime(), p.m[key], p.d]);
  const rt = (db.posture || []).filter(p => p.view === 'front' && p.m && p.m.ratio).sort((a, b) => a.d.localeCompare(b.d)).map(p => [dt(p.d).getTime(), p.m.ratio, p.d]);
  return `<div class="grid g-main"><div class="stack">
    <div class="card"><div class="card-h"><span>Weekly posture photo</span></div><div class="row wrap gap"><div class="seg" role="group" aria-label="View">${[['side', 'Side'], ['front', 'Front']].map(([id, n]) => `<button aria-pressed="${id === view}" data-act="postview" data-v="${id}">${n}</button>`).join('')}</div><button class="btn accent" data-act="postureStart" data-view="${view}">${ico('camera')} Take a ${view} photo</button></div>
      <p class="note" style="margin-top:12px">${view === 'side' ? 'Side view shows forward head and rounded shoulders: the neck and chest-opening work in your plan target these.' : 'Front view shows shoulder and hip level, and a shoulder-to-hip width ratio that should rise as your back and shoulders grow.'} Once a week is plenty.</p></div>
    <div class="card"><div class="card-h"><span>History</span><span class="mono">${list.length}</span></div>${list.length ? `<div class="photos">${list.slice().reverse().map(p => `<figure class="photo" style="margin:0"><img data-photo="${p.photo}" alt="${esc(view)} posture photo, ${esc(shortDay(p.d))}"><figcaption class="cap"><span>${p.m ? (view === 'side' ? fmtN(p.m.fwdHead, 0) + '° head' : 'S:H ' + p.m.ratio) : ''}</span><span>${esc(shortDay(p.d))}</span></figcaption><button class="del" data-act="delpost" data-id="${p.id}" aria-label="Delete">${ico('x')}</button></figure>`).join('')}</div>` : '<div class="empty"><b>No posture photos yet.</b>Take your first one now. It becomes your baseline.</div>'}</div></div>
    <div class="stack"><div class="card"><div class="card-h"><span>${esc(lab)}</span></div>${pts.length > 1 ? lineChart({ series: [{ pts: pts.map(p => [p[0], p[1]]), cls: 'acc', dots: true }], yPad: 2, ymin: 0, xTicks: pts.filter((_, i) => i % Math.ceil(pts.length / 4) === 0).map(p => [p[0], dt(p[2]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]), ylabel: v => fmtN(v, 0) }) : '<div class="empty">The trend appears after two photos.</div>'}</div>
      ${view === 'front' ? `<div class="card"><div class="card-h"><span>Shoulder to hip width</span></div>${rt.length > 1 ? lineChart({ series: [{ pts: rt.map(p => [p[0], p[1]]), cls: 'acc', dots: true }], yPad: 0.1, xTicks: rt.filter((_, i) => i % Math.ceil(rt.length / 4) === 0).map(p => [p[0], dt(p[2]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]), ylabel: v => fmtN(v, 2) }) : '<div class="empty">Needs two front photos.</div>'}<p class="note" style="margin-top:8px">A V-taper proxy from joint positions, not a waist measurement. For true V-taper, use the shoulder and waist tape on the Body tab.</p></div>` : ''}</div></div>`;
}
ACT.postview = d => { ui.postView = d.v; render(); };
ACT.delpost = d => confirmDlg('Delete this posture photo?', 'Delete', async () => { const p = (db.posture || []).find(x => x.id === d.id); db.posture = (db.posture || []).filter(x => x.id !== d.id); try { if (p) await idb.del(p.photo); } catch (e) { /* ignore */ } save(); render(); }, true);

/* ---------- weekly review tab ---------- */
function reviewCards(max = 99, compact = false, only = null) {
  const items = (only || buildReview()).slice(0, max);
  return items.map(it => `<div class="rv ${it.sev}"><div class="rv-dot" aria-hidden="true"></div><div class="rv-main"><b>${esc(it.title)}</b>${compact ? '' : `<p>${esc(it.body)}</p>`}${it.action ? `<div class="row gap wrap" style="margin-top:10px">${it.action.go ? `<a class="btn sm solid" href="${it.action.go}">${esc(it.action.label)}</a>` : `<button class="btn sm solid" data-act="${it.action.act}">${esc(it.action.label)}</button>`}${it.sev !== 'good' ? `<button class="btn sm ghost" data-act="snooze" data-id="${esc(it.id)}">Not now</button>` : ''}</div>` : it.sev === 'watch' && !compact ? `<div style="margin-top:8px"><button class="link note" data-act="snooze" data-id="${esc(it.id)}">Hide for a week</button></div>` : ''}</div></div>`).join('');
}
function reviewTab() {
  const log = (db.coachLog || []).slice().reverse().slice(0, 12);
  return `<div class="grid g-main"><div class="stack"><div class="card"><div class="card-h"><span>This week</span><span class="mono">${esc(shortDay(mondayOf(today())))} to ${esc(shortDay(addDays(mondayOf(today()), 6)))}</span></div><div class="rvs">${reviewCards()}</div></div></div>
    <div class="stack"><div class="card"><div class="card-h"><span>What the review reads</span></div><ul class="bullets note"><li>Seven-day weight average against your plan's weekly gain range.</li><li>Calories and protein on the days you logged food.</li><li>Best estimated max on your main lifts over the last six sessions.</li><li>Sessions done against sessions planned, sets per muscle, sleep.</li><li>Form scores and posture photos, if you use the Form Coach.</li></ul><p class="note">It only speaks up with enough data. It never changes your targets without you pressing the button.</p></div>
      <div class="card"><div class="card-h"><span>Changes it made</span></div>${log.length ? log.map(l => `<div class="tl-row"><span class="d">${esc(shortDay(l.d))}</span><span>${esc(l.t)}</span></div>`).join('') : '<div class="empty">Nothing changed yet.</div>'}</div></div></div>`;
}

function viewCoach() {
  const tab = ui.coachTab = ui.coachTab || 'form', n = reviewCount();
  const tabs = [['form', 'Form check'], ['posture', 'Posture'], ['review', 'Review' + (n ? ` (${n})` : '')]];
  return `<div class="page"><div class="head"><div><div class="eyebrow">07 / Coach</div><h1 class="display">A second pair <em>of eyes.</em></h1></div></div>
    <div class="tabs-inline" role="tablist">${tabs.map(([id, nme]) => `<button role="tab" aria-selected="${tab === id}" data-act="coachtab" data-t="${id}">${esc(nme)}</button>`).join('')}</div>
    ${tab === 'form' ? formTab() : tab === 'posture' ? postureTab() : reviewTab()}</div>`;
}

/* Today: the weekly review in miniature */
function reviewToday() {
  const items = buildReview(); const hot = items.filter(i => i.sev !== 'good' && i.id !== 'quiet');
  if (!hot.length && !hasStarted()) return '';
  if (!hot.length) return '';
  return `<div class="card"><div class="card-h"><span>Weekly review</span><a class="link mono" href="#/coach" data-act="gocoach" data-t="review">${hot.length} to look at</a></div><div class="rvs">${reviewCards(2, true, hot)}</div></div>`;
}
ACT.gocoach = d => { ui.coachTab = d.t || 'form'; };
