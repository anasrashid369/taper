/* ==================================================================
   Form coach, part 1: pure analysis. No DOM, no camera. It takes a list of
   pose frames and returns reps, flags and a score. Everything here is also
   exercised by the built-in demo set and by the automated tests.
   Frame = { t: seconds, p: [x0,y0,v0, x1,y1,v1, ...] } for the 19 tracked
   landmarks in KEEP order. x,y are 0..1 of the image, v is visibility 0..1.
   ================================================================== */
const KEEP = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
const SLOT = {}; KEEP.forEach((n, i) => { SLOT[n] = i; });
const L = { nose: 0, lEar: 7, rEar: 8, lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lHip: 23, rHip: 24, lKn: 25, rKn: 26, lAn: 27, rAn: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32 };
const SKEL = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [28, 30], [30, 32], [27, 31], [28, 32], [0, 7], [0, 8]];

/* point access, aspect corrected so angles are true */
const pt = (f, n, ar) => { const i = SLOT[n] * 3; return { x: f.p[i] * ar, y: f.p[i + 1], v: f.p[i + 2] }; };
const vis = (f, n) => f.p[SLOT[n] * 3 + 2];
const deg = r => r * 180 / Math.PI;
function angleAt(a, b, c) {
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
  const d = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y); if (!d) return 180;
  return deg(Math.acos(clamp((v1x * v2x + v1y * v2y) / d, -1, 1)));
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
/* angle of segment a->b from straight up, in degrees (0 = vertical, positive = leaning to +x) */
const fromVertical = (a, b) => deg(Math.atan2(b.x - a.x, -(b.y - a.y)));

/* ---------- smoothing: One Euro filter, per coordinate ---------- */
class OneEuro {
  constructor(minCut = 1.6, beta = 0.05) { this.mc = minCut; this.b = beta; this.x = null; this.dx = 0; this.t = 0; }
  static a(cut, dt) { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
  f(v, t) {
    if (this.x === null) { this.x = v; this.t = t; return v; }
    const dt = Math.max(1e-3, t - this.t); this.t = t;
    const dx = (v - this.x) / dt; this.dx += OneEuro.a(1, dt) * (dx - this.dx);
    const cut = this.mc + this.b * Math.abs(this.dx);
    this.x += OneEuro.a(cut, dt) * (v - this.x); return this.x;
  }
}
class FrameSmoother {
  constructor() { this.f = KEEP.map(() => [new OneEuro(), new OneEuro()]); }
  push(t, raw) { // raw: 33 landmarks {x,y,visibility}
    const p = new Array(KEEP.length * 3);
    KEEP.forEach((n, i) => { const r = raw[n]; p[i * 3] = this.f[i][0].f(r.x, t); p[i * 3 + 1] = this.f[i][1].f(r.y, t); p[i * 3 + 2] = r.visibility ?? 1; });
    return { t, p };
  }
}

/* ---------- which body side faces the camera, which view are we in ---------- */
function pickSide(f, groups) {
  const sum = side => groups.reduce((a, g) => a + vis(f, side === 'l' ? L['l' + g] : L['r' + g]), 0);
  return sum('l') >= sum('r') ? 'l' : 'r';
}
function viewOf(frames, ar) {
  const rs = [];
  frames.forEach((f, i) => { if (i % 3) return; const a = pt(f, L.lSh, ar), b = pt(f, L.rSh, ar), h1 = pt(f, L.lHip, ar), h2 = pt(f, L.rHip, ar); if (Math.min(a.v, b.v, h1.v, h2.v) < 0.5) return; const t = dist(mid(a, b), mid(h1, h2)); if (t > 0.05) rs.push(dist(a, b) / t); });
  if (rs.length < 3) return 'unknown';
  rs.sort((a, b) => a - b); const m = rs[rs.length >> 1];
  return m < 0.5 ? 'side' : m > 0.72 ? 'front' : 'angled';
}

/* ---------- exercise definitions ---------- */
/* signal(f, ctx) gives the joint angle that makes one rep. hi = "fully extended", lo = "deep enough to be a rep".
   ecc = which way of the signal is the lowering phase. */
const COACH = {
  squat: { name: 'Squat', libs: ['squat', 'goblet', 'leg-press', 'hack', 'lunge'], hi: 158, lo: 128, ecc: 'down', groups: ['Hip', 'Kn', 'An'], sig: 'knee', want: 'side', short: 'Side-on, hip height',
    place: 'Side-on to the phone, at hip height, 2 to 3 metres away. Full body in frame, feet included. Landscape works best.' },
  pull: { name: 'Pull-up or pulldown', libs: ['pullup', 'assisted-pullup', 'lat-pulldown', 'neutral-pulldown'], hi: 142, lo: 108, ecc: 'up', groups: ['Sh', 'El', 'Wr'], sig: 'elbow', want: 'side', short: 'Side-on, chest height',
    place: 'Side-on, at chest height, 2 to 3 metres away. Your arms, shoulders and hips must be visible for the whole rep.' },
  curl: { name: 'Biceps curl', libs: ['db-curl', 'hammer', 'ez-curl', 'incline-curl', 'preacher', 'spider', 'bayesian'], hi: 146, lo: 105, ecc: 'up', groups: ['Sh', 'El', 'Wr'], sig: 'elbow', want: 'side', short: 'Side-on, chest height',
    place: 'Side-on, at chest height, 2 metres away. Keep your working arm facing the phone.' },
  pushup: { name: 'Push-up', libs: [], hi: 150, lo: 112, ecc: 'down', groups: ['Sh', 'El', 'Wr'], sig: 'elbow', want: 'side', short: 'Side-on, floor level',
    place: 'Side-on, phone on the floor or a low stool, 2 metres away. Head to feet in frame.' },
  hinge: { name: 'Romanian deadlift', libs: ['rdl', 'deadlift', 'hip-thrust'], hi: 160, lo: 135, ecc: 'down', groups: ['Sh', 'Hip', 'Kn'], sig: 'hip', want: 'side', short: 'Side-on, hip height',
    place: 'Side-on, at hip height, 2 to 3 metres away. Full body in frame.' }
};
const COACH_ORDER = ['squat', 'pull', 'curl', 'pushup', 'hinge'];
const coachFor = libId => COACH_ORDER.find(k => COACH[k].libs.includes(libId)) || null;

function ctxFor(ex, frames, ar) {
  const f0 = frames[Math.min(frames.length - 1, frames.length >> 1)] || frames[0];
  const side = pickSide(f0, COACH[ex].groups);
  const view = viewOf(frames, ar);
  return { ex, ar, side, view };
}
const S2 = (c, n) => c.side === 'l' ? 'l' + n : 'r' + n;
function jointAngles(f, c) {
  const P = n => pt(f, L[S2(c, n)], c.ar);
  return { knee: angleAt(P('Hip'), P('Kn'), P('An')), elbow: angleAt(P('Sh'), P('El'), P('Wr')), hip: angleAt(P('Sh'), P('Hip'), P('Kn')) };
}
const usable = (f, c, groups) => groups.every(g => vis(f, L[S2(c, g)]) >= 0.45);
const torsoLean = (f, c) => { const sh = pt(f, L[S2(c, 'Sh')], c.ar), hp = pt(f, L[S2(c, 'Hip')], c.ar); return Math.abs(fromVertical(hp, sh)); };

/* ---------- rep detection ---------- */
class RepFinder {
  constructor(cfg) { this.cfg = cfg; this.state = 'wait'; this.i0 = 0; this.min = 999; this.minI = 0; this.lastTop = -1; this.t0 = 0; }
  /* returns {i0, i1, minI} when a rep completes */
  push(i, t, s) {
    const c = this.cfg;
    if (this.state === 'wait') { if (s >= c.hi) { this.state = 'top'; this.lastTop = i; this.t0 = t; } return null; }
    if (this.state === 'top') {
      if (s >= c.hi) { this.lastTop = i; this.t0 = t; return null; }
      this.state = 'move'; this.i0 = this.lastTop; this.min = s; this.minI = i; return null;
    }
    if (s < this.min) { this.min = s; this.minI = i; }
    if (t - this.t0 > 20) { this.state = 'wait'; return null; }
    if (s >= c.hi) {
      const out = this.min < c.lo ? { i0: this.i0, i1: i, minI: this.minI } : null;
      this.state = 'top'; this.lastTop = i; this.t0 = t; return out;
    }
    return null;
  }
}

/* ---------- per rep analysis ---------- */
const FL = (id, sev, msg) => ({ id, sev, msg });
/* highest value of the signal within n frames of i (n < 0 looks backwards): the true fully-extended point around a rep boundary */
const peakNear = (sig, i, n) => { let m = sig[i]; const a = n < 0 ? Math.max(0, i + n) : i, b = n < 0 ? i : Math.min(sig.length - 1, i + n); for (let k = a; k <= b; k++) m = Math.max(m, sig[k]); return m; };
function analyseRep(ex, frames, sig, rep, c) {
  const cfg = COACH[ex], fl = [], m = {};
  const { i0, i1, minI } = rep, f0 = frames[i0], fb = frames[minI], f1 = frames[i1];
  const dur = f1.t - f0.t, tDown = fb.t - f0.t, tUp = f1.t - fb.t;
  const eccT = cfg.ecc === 'down' ? tDown : tUp;
  m.min = Math.round(sig[minI]); m.dur = +dur.toFixed(2); m.ecc = +eccT.toFixed(2);
  const slice = k => { const a = []; for (let i = i0; i <= i1; i++) a.push(k(frames[i])); return a; };
  const P = (f, n) => pt(f, L[S2(c, n)], c.ar);
  const side = c.view !== 'front';
  const lowT = { squat: 0.6, pull: 0.7, curl: 0.7, pushup: 0.5, hinge: 0.6 }[ex];
  if (eccT < lowT) fl.push(FL('fast', 'minor', cfg.ecc === 'down' ? 'You dropped into the bottom. Lower in about two seconds.' : 'You let the weight fall. Lower it slowly, about two seconds.'));

  if (ex === 'squat') {
    const hp = P(fb, 'Hip'), kn = P(fb, 'Kn'), an = P(fb, 'An');
    const thigh = dist(hp, kn) || 0.2, d = (hp.y - kn.y) / thigh; m.depth = +d.toFixed(2);
    if (side) {
      if (d < -0.42 || sig[minI] > 118) fl.push(FL('shallow', 'major', 'Too shallow. Aim for your thighs parallel to the floor or lower.'));
      else if (d < -0.27) fl.push(FL('almost', 'minor', 'Just above parallel. A little deeper and it counts fully.'));
      const lean = torsoLean(fb, c); m.lean = Math.round(lean);
      if (lean > 68) fl.push(FL('lean', 'major', 'Chest dropping too far forward. Keep your chest up and push your knees out.'));
      // hips rising before the chest
      const n = i1 - minI; if (n > 4) { const j = minI + Math.round(n * 0.35), l2 = torsoLean(frames[j], c); m.lean2 = Math.round(l2 - lean); if (l2 - lean > 16 && sig[j] - sig[minI] < 26) fl.push(FL('hipsup', 'major', 'Hips rose faster than your chest. Drive up with your chest and legs together.')); }
    } else if (c.view === 'front') {
      const Lk = pt(fb, L.lKn, c.ar), Rk = pt(fb, L.rKn, c.ar), La = pt(fb, L.lAn, c.ar), Ra = pt(fb, L.rAn, c.ar);
      const top = frames[i0], Tk = dist(pt(top, L.lKn, c.ar), pt(top, L.rKn, c.ar)), Ta = dist(pt(top, L.lAn, c.ar), pt(top, L.rAn, c.ar));
      const r0 = Ta ? Tk / Ta : 1, r1 = dist(La, Ra) ? dist(Lk, Rk) / dist(La, Ra) : 1; m.cave = +(r1 / r0).toFixed(2);
      if (r1 / r0 < 0.82) fl.push(FL('cave', 'major', 'Knees caving inward. Push them out over your toes.'));
      const aL = angleAt(pt(fb, L.lHip, c.ar), Lk, La), aR = angleAt(pt(fb, L.rHip, c.ar), Rk, Ra); m.asym = Math.round(Math.abs(aL - aR));
      if (Math.abs(aL - aR) > 14) fl.push(FL('uneven', 'minor', 'One side is bending more than the other. Check that your weight is centred.'));
    }
  }

  if (ex === 'pull') {
    const top = sig[minI]; m.top = Math.round(top);
    const lowA = Math.min(peakNear(sig, i0, -10), peakNear(sig, i1, 10));
    m.bottom = Math.round(lowA);
    if (top > 88) fl.push(FL('partial', 'major', 'Half rep. Pull until your elbows are fully bent and your chest is up.'));
    if (lowA < 146) fl.push(FL('stretch', 'minor', 'You did not reach a full stretch at the bottom. Let your arms straighten each rep.'));
    const sway = slice(f => torsoLean(f, c)); m.sway = Math.round(Math.max(...sway) - Math.min(...sway));
    if (m.sway > 16) fl.push(FL('swing', 'major', 'Body swinging. Brace your core and pull with your back, not momentum.'));
  }

  if (ex === 'curl') {
    m.top = Math.round(sig[minI]); const lowA = Math.min(peakNear(sig, i0, -10), peakNear(sig, i1, 10)); m.bottom = Math.round(lowA);
    if (sig[minI] > 78) fl.push(FL('partial', 'major', 'Curl higher. Squeeze until your forearm is close to your shoulder.'));
    if (lowA < 142) fl.push(FL('stretch', 'minor', 'Lower all the way down so the biceps get a full stretch.'));
    const sh = slice(f => P(f, 'Sh')), el = slice(f => P(f, 'El')), tl = dist(P(f0, 'Sh'), P(f0, 'Hip')) || 0.25;
    const dx = el.map((e, i) => (e.x - sh[i].x) / tl); m.drift = +(Math.max(...dx) - Math.min(...dx)).toFixed(2);
    if (side && m.drift > 0.3) fl.push(FL('elbow', 'major', 'Elbows drifting forward. Pin them to your sides so the biceps do the work.'));
    const sway = slice(f => torsoLean(f, c)); m.sway = Math.round(Math.max(...sway) - Math.min(...sway));
    if (m.sway > 11) fl.push(FL('swing', 'major', 'Leaning back to swing the weight. Go lighter and keep your torso still.'));
  }

  if (ex === 'pushup') {
    m.min = Math.round(sig[minI]);
    if (sig[minI] > 104) fl.push(FL('shallow', 'major', 'Go lower. Chest toward the floor, elbows near 90 degrees.'));
    const s = P(fb, 'Sh'), h = P(fb, 'Hip'), a = P(fb, 'An'); const line = angleAt(s, h, a); m.line = Math.round(line);
    if (side && line < 163) { const t = (a.x - s.x) ? (h.x - s.x) / (a.x - s.x) : 0.5, ly = s.y + (a.y - s.y) * t; fl.push(h.y > ly ? FL('sag', 'major', 'Hips sagging. Squeeze your glutes and brace your abs.') : FL('pike', 'major', 'Hips too high. Keep your body in one straight line.')); }
  }

  if (ex === 'hinge') {
    const hip = sig[minI]; m.hip = Math.round(hip);
    const kn = Math.min(...slice(f => angleAt(P(f, 'Hip'), P(f, 'Kn'), P(f, 'An')))); m.knee = Math.round(kn);
    if (kn < 128) fl.push(FL('squatty', 'major', 'Knees bending too much. Push your hips back instead of sitting down.'));
    if (hip > 128) fl.push(FL('shallow', 'minor', 'Hinge further back until you feel your hamstrings stretch.'));
    const lean = torsoLean(fb, c); m.lean = Math.round(lean);
  }

  const score = clamp(100 - fl.reduce((a, x) => a + (x.sev === 'major' ? 22 : 8), 0), 0, 100);
  return { i0, i1, minI, t0: +f0.t.toFixed(2), t1: +f1.t.toFixed(2), m, flags: fl, score };
}

/* ---------- whole set ---------- */
function analyseSet(ex, frames, ar) {
  const cfg = COACH[ex];
  const out = { ex, ar, view: 'unknown', side: 'l', reps: [], quality: 0, notes: [], frames: frames.length, secs: frames.length ? +(frames[frames.length - 1].t - frames[0].t).toFixed(1) : 0 };
  if (frames.length < 8) return out;
  const c = ctxFor(ex, frames, ar); out.view = c.view; out.side = c.side;
  const sig = frames.map(f => jointAngles(f, c)[cfg.sig]);
  const ok = frames.map(f => usable(f, c, cfg.groups));
  out.quality = +(ok.filter(Boolean).length / frames.length).toFixed(2);
  const rf = new RepFinder(cfg), found = [];
  frames.forEach((f, i) => { if (!ok[i]) return; const r = rf.push(i, f.t, sig[i]); if (r) found.push(r); });
  out.reps = found.map(r => analyseRep(ex, frames, sig, r, c));
  out.score = out.reps.length ? Math.round(out.reps.reduce((a, r) => a + r.score, 0) / out.reps.length) : 0;
  out.sig = sig.map(v => Math.round(v));
  out.notes = coachNotes(ex, out, c);
  return out;
}

function coachNotes(ex, set, c) {
  const n = [], R = set.reps, cfg = COACH[ex];
  if (set.quality < 0.6) n.push('Your joints were out of view for much of the set. Step back or move the phone so your whole body shows.');
  if (!R.length) { n.push(`No full reps found. A rep counts when ${cfg.sig === 'knee' ? 'your knees' : cfg.sig === 'hip' ? 'your hips' : 'your elbows'} bend deeply and then straighten again.`); return n; }
  if (c.view === 'front' && cfg.want === 'side') n.push('I saw you from the front, so I checked knee cave and left/right balance. Film from the side to check depth and back angle.');
  if (c.view === 'angled') n.push('The camera was at an angle. Filming straight from the side gives more reliable numbers.');
  const cnt = {}; R.forEach(r => r.flags.forEach(f => { cnt[f.id] = cnt[f.id] || { n: 0, msg: f.msg, sev: f.sev }; cnt[f.id].n++; }));
  Object.values(cnt).sort((a, b) => (b.sev === 'major') - (a.sev === 'major') || b.n - a.n).slice(0, 3).forEach(x => n.push(`${x.msg} (${x.n} of ${R.length} reps)`));
  if (R.length >= 4) {
    const h = R.length >> 1, a = R.slice(0, h), b = R.slice(R.length - h), avg = (xs, k) => xs.reduce((s, r) => s + r.m[k], 0) / xs.length;
    const dm = avg(b, 'min') - avg(a, 'min'), de = avg(b, 'dur') / avg(a, 'dur');
    if (dm > 9 && ex !== 'hinge') n.push(`Your range shrank by about ${Math.round(dm)} degrees in the last reps. That is where fatigue shows: stop the set one rep earlier or rest longer.`);
    if (de > 1.45) n.push('Reps slowed down a lot at the end. The last reps were your hardest, so that is a good place to stop.');
  }
  if (!n.length || n.every(x => x.startsWith('I saw'))) n.push('Clean set. Reps were consistent and no form flags came up.');
  return n;
}

/* ---------- storing frames compactly ---------- */
function packFrames(frames) {
  const n = frames.length, w = KEEP.length * 3, a = new Int16Array(n * (w + 1));
  frames.forEach((f, i) => { const o = i * (w + 1); a[o] = Math.round(f.t * 100); for (let k = 0; k < w; k++) a[o + 1 + k] = Math.round(f.p[k] * (k % 3 === 2 ? 100 : 10000)); });
  const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  return btoa(s);
}
function unpackFrames(b64) {
  const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const a = new Int16Array(u.buffer), w = KEEP.length * 3, n = Math.floor(a.length / (w + 1)), out = [];
  for (let i = 0; i < n; i++) { const o = i * (w + 1), p = new Array(w); for (let k = 0; k < w; k++) p[k] = a[o + 1 + k] / (k % 3 === 2 ? 100 : 10000); out.push({ t: a[o] / 100, p }); }
  return out;
}

/* ---------- a synthetic lifter: powers the demo set and the tests ---------- */
const BODY = { thigh: 0.22, shin: 0.22, torso: 0.27, arm: 0.15, fore: 0.14 };
const dirv = g => ({ x: Math.sin(g), y: Math.cos(g) }); // 0 = down, PI/2 = forward (+x), PI = up
const add = (a, v, l) => ({ x: a.x + v.x * l, y: a.y + v.y * l });
function lmFill(joints) {
  const raw = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.0 }));
  Object.entries(joints).forEach(([k, v]) => { const n = L[k]; if (n === undefined) return; raw[n] = { x: v.x, y: v.y, visibility: 0.95 }; });
  return raw;
}
function lrPair(j, name, p, dx = 0.012) { j['l' + name] = p; j['r' + name] = { x: p.x - dx, y: p.y }; }
function simFrame(ex, ph, o = {}) { // ph 0..1 : 0 = start/top, 0.5 = bottom of the rep
  const depth = Math.sin(Math.PI * ph) ** 1; const j = {}; const ax = 0.5, ay = 0.9;
  const faceR = o.dir !== -1;
  const flip = p => faceR ? p : { x: 1 - p.x, y: p.y };
  if (ex === 'squat' || ex === 'hinge') {
    let a, thk, lam;
    if (ex === 'squat') { const dp = (o.depth ?? 1) * depth, kn = 172 - dp * 88; a = 0.08 + dp * 0.3; thk = kn; lam = 0.15 + dp * (0.5 + (o.lean || 0)); if (o.hipsUp && ph > 0.5) lam += (ph - 0.5) * 1.2; }
    else { const dp = (o.depth ?? 1) * depth; thk = 172 - dp * (o.squatty ? 62 : 14); a = 0.05 + dp * (o.squatty ? 0.3 : 0.04); lam = dp * (1.2 + (o.lean || 0)) + 0.05; }
    const ankle = { x: ax, y: ay }, knee = add(ankle, dirv(Math.PI - a), BODY.shin);
    const g = -a - thk * Math.PI / 180, hip = add(knee, dirv(g), BODY.thigh);
    const sh = add(hip, dirv(Math.PI - lam), BODY.torso);
    lrPair(j, 'An', ankle); lrPair(j, 'Kn', knee); lrPair(j, 'Hip', hip); lrPair(j, 'Sh', sh);
    lrPair(j, 'Heel', { x: ax - 0.03, y: ay + 0.01 }); lrPair(j, 'Toe', { x: ax + 0.07, y: ay + 0.02 });
    const el = add(sh, dirv(0.1 + (ex === 'squat' ? 1.0 * depth : 0)), BODY.arm), wr = add(el, dirv(1.2), BODY.fore);
    lrPair(j, 'El', el); lrPair(j, 'Wr', wr);
    j.nose = add(sh, dirv(Math.PI - lam + 0.2), 0.14); j.nose.y -= 0.02; lrPair(j, 'Ear', add(sh, dirv(Math.PI - lam + 0.05), 0.1));
  }
  if (ex === 'curl') {
    const dp = depth * (o.depth ?? 1), th = 168 - dp * 128, sway = (o.sway || 0) * depth;
    const hip = { x: ax, y: 0.55 }, sh = add(hip, dirv(Math.PI - 0.0 - sway), BODY.torso);
    const el = add(sh, dirv(0.04 + (o.drift || 0) * depth * 1.3), BODY.arm);
    const gw = Math.PI - th * Math.PI / 180 + 0.04 + (o.drift || 0) * depth * 1.3, wr = add(el, dirv(gw), BODY.fore);
    const kn = { x: ax + 0.01, y: hip.y + BODY.thigh }, an = { x: ax, y: ay };
    lrPair(j, 'Hip', hip); lrPair(j, 'Sh', sh); lrPair(j, 'El', el); lrPair(j, 'Wr', wr); lrPair(j, 'Kn', kn); lrPair(j, 'An', an);
    j.nose = add(sh, dirv(Math.PI - sway), 0.14); lrPair(j, 'Ear', add(sh, dirv(Math.PI - sway), 0.1));
  }
  if (ex === 'pull') {
    const dp = depth * (o.depth ?? 1), th = 172 - dp * 108, sway = (o.sway || 0) * Math.sin(ph * Math.PI * 4);
    const wr = { x: ax, y: 0.2 }; const el = add(wr, dirv(Math.PI * 0.0 + 0.0), BODY.fore); // forearm hangs down from the bar
    const gs = -(Math.PI - th * Math.PI / 180); const sh = add(el, dirv(gs), BODY.arm);
    const hip = add(sh, dirv(0.0 + sway), BODY.torso), kn = add(hip, dirv(0.05), BODY.thigh), an = add(kn, dirv(0.05), BODY.shin);
    lrPair(j, 'Wr', wr); lrPair(j, 'El', el); lrPair(j, 'Sh', sh); lrPair(j, 'Hip', hip); lrPair(j, 'Kn', kn); lrPair(j, 'An', an);
    j.nose = add(sh, dirv(Math.PI + 0.3), 0.13); lrPair(j, 'Ear', add(sh, dirv(Math.PI + 0.15), 0.1));
  }
  if (ex === 'pushup') {
    const dp = depth * (o.depth ?? 1), th = 168 - dp * 88; const floor = 0.85;
    const wr = { x: 0.78, y: floor }; const el = add(wr, dirv(Math.PI + 0.0), BODY.fore);
    const s2 = add(el, dirv(-(th * Math.PI / 180) + 0.0), BODY.arm);
    const shoulder = { x: s2.x, y: s2.y };
    const Lb = BODY.thigh + BODY.shin + BODY.torso; const ankleX = shoulder.x - Math.sqrt(Math.max(0.01, Lb * Lb - (floor - shoulder.y) ** 2));
    const an = { x: ankleX, y: floor }; const u = { x: (shoulder.x - an.x) / Lb, y: (shoulder.y - an.y) / Lb };
    const hip = { x: an.x + u.x * (BODY.shin + BODY.thigh), y: an.y + u.y * (BODY.shin + BODY.thigh) + (o.sag || 0) }, kn = { x: an.x + u.x * BODY.shin, y: an.y + u.y * BODY.shin };
    lrPair(j, 'Wr', wr); lrPair(j, 'El', el); lrPair(j, 'Sh', shoulder); lrPair(j, 'Hip', hip); lrPair(j, 'Kn', kn); lrPair(j, 'An', an);
    j.nose = { x: shoulder.x + 0.1, y: shoulder.y + 0.02 }; lrPair(j, 'Ear', { x: shoulder.x + 0.06, y: shoulder.y }); lrPair(j, 'Toe', { x: an.x - 0.05, y: floor });
  }
  Object.keys(j).forEach(k => { const v = j[k]; j[k] = flip(v); });
  return lmFill(j);
}
/* tempo(i) lets a test slow the last reps; jitter adds measurement noise */
function simSet(ex, { reps = 6, fps = 15, repSec = 3, rest = 1.2, jitter = 0.002, per = null, seed = 7, ar = 16 / 9 } = {}) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 - 0.5; };
  const frames = [], sm = new FrameSmoother(); let t = 0;
  const push = raw => { raw.forEach(p => { p.x = 0.5 + (p.x - 0.5) / ar + rnd() * jitter * 2; p.y += rnd() * jitter * 2; }); frames.push(sm.push(t, raw)); t += 1 / fps; };
  for (let i = 0; i < fps * 1.5; i++) push(simFrame(ex, 0, per ? per(0) : {}));
  for (let r = 0; r < reps; r++) {
    const opt = per ? per(r) : {}, sec = repSec * (opt.slow || 1), n = Math.round(sec * fps);
    for (let i = 0; i < n; i++) push(simFrame(ex, i / n, opt));
    for (let i = 0; i < Math.round(rest * fps); i++) push(simFrame(ex, 0, opt));
  }
  return frames;
}

/* ==================================================================
   Posture from a single photo. raw = 33 landmarks {x,y,visibility}.
   These are proxies from a 2D photo, so compare like with like over time.
   ================================================================== */
function postureMetrics(view, raw, ar) {
  const q = n => ({ x: raw[n].x * ar, y: raw[n].y, v: raw[n].visibility ?? 0 });
  const need = view === 'front' ? [11, 12, 23, 24, 27, 28] : [7, 8, 11, 12, 23, 24, 27, 28];
  const miss = need.filter(n => q(n).v < 0.5);
  const out = { view, ok: !miss.length, missing: miss.length, m: {}, items: [] };
  if (view === 'front') {
    const lS = q(11), rS = q(12), lH = q(23), rH = q(24), nose = q(0), lE = q(7), rE = q(8);
    const sw = dist(lS, rS) || 1, hw = dist(lH, rH) || 1, torso = dist(mid(lS, rS), mid(lH, rH)) || 1;
    const tilt = (a, b) => deg(Math.atan2(a.y - b.y, Math.abs(a.x - b.x) || 1e-6)); // + = a lower than b on the image
    // anatomical left is on the image right for a camera facing the person
    const shT = tilt(lS, rS), hpT = tilt(lH, rH), hdT = lE.v > .3 && rE.v > .3 ? tilt(lE, rE) : 0;
    out.m = { shTilt: +Math.abs(shT).toFixed(1), shLow: shT > 0 ? 'left' : 'right', hipTilt: +Math.abs(hpT).toFixed(1), headTilt: +Math.abs(hdT).toFixed(1), ratio: +(sw / hw).toFixed(2), headShift: +((nose.x - mid(lS, rS).x) / sw).toFixed(2), lean: +((mid(lS, rS).x - mid(lH, rH).x) / torso).toFixed(2) };
    out.items = [
      rate('Shoulder level', out.m.shTilt, [2, 4], '°', `${out.m.shLow} shoulder sits lower`, 'Level shoulders. Keep training pulling and pushing evenly.'),
      rate('Hip level', out.m.hipTilt, [2, 4], '°', 'hips are not level (stand evenly, equal weight on both feet)', 'Hips are level.'),
      rate('Head over shoulders', Math.abs(out.m.headShift), [0.1, 0.2], '', 'head sits off-centre', 'Head is centred.'),
      { label: 'Shoulder to hip width', val: out.m.ratio + ' : 1', note: 'A V-taper proxy. It should rise slowly as your back and shoulders grow. Compare only with the same distance and pose.', lvl: 'info' }
    ];
  } else {
    const dir = q(0).x >= (q(7).x + q(8).x) / 2 ? 1 : -1, // the nose sits in front of the ears
       sideN = q(11).v + q(23).v + q(7).v >= q(12).v + q(24).v + q(8).v ? 'l' : 'r';
    const ear = q(sideN === 'l' ? 7 : 8), sh = q(sideN === 'l' ? 11 : 12), hp = q(sideN === 'l' ? 23 : 24), an = q(sideN === 'l' ? 27 : 28), kn = q(sideN === 'l' ? 25 : 26);
    const torso = dist(sh, hp) || 1;
    const fh = deg(Math.atan2((ear.x - sh.x) * dir, sh.y - ear.y)), off = p => +((p.x - an.x) * dir / torso).toFixed(2);
    out.m = { fwdHead: +fh.toFixed(1), earOff: off(ear), shOff: off(sh), hipOff: off(hp), kneeOff: off(kn), trunk: +fromVertical(hp, sh).toFixed(1) * dir, dir };
    out.m.trunk = +Math.abs(out.m.trunk).toFixed(1);
    out.items = [
      rate('Forward head', Math.max(0, out.m.fwdHead), [14, 24], '°', 'head sits forward of your shoulders. Chin tucks and rows help.', 'Head stacks well over your shoulders.'),
      rate('Shoulders vs hips', Math.max(0, out.m.shOff - out.m.hipOff), [0.1, 0.2], '', 'shoulders roll forward of your hips. Face pulls and chest-opening work help.', 'Shoulders sit over your hips.'),
      rate('Trunk lean', out.m.trunk, [5, 10], '°', 'you are leaning. Stand tall and relaxed, then retake.', 'Standing tall.')
    ];
  }
  return out;
}
function rate(label, v, [a, b], unit, bad, good) {
  const lvl = v <= a ? 'good' : v <= b ? 'watch' : 'work';
  return { label, val: (unit === '°' ? v.toFixed(1) : v.toFixed(2)) + (unit ? '°' : ''), lvl, note: lvl === 'good' ? good : lvl === 'watch' ? 'Slight: ' + bad : 'Noticeable: ' + bad };
}
