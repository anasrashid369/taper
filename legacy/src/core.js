/* ==================================================================
   Core: helpers, storage, dialogs, icons, charts, domain logic
   ================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const r1 = v => Math.round(v * 10) / 10;
const fmtN = (v, d = 1) => { if (!Number.isFinite(v)) return '-'; const s = (Math.round(v * 10 ** d) / 10 ** d).toFixed(d); return d ? s.replace(/\.?0+$/, '') : s; };
const thousands = v => Math.round(v).toLocaleString('en-US');

/* ---------- dates ---------- */
const DAY_MS = 864e5;
const pad = n => String(n).padStart(2, '0');
const key = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dt = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = dt(k); d.setDate(d.getDate() + n); return key(d); };
const diffDays = (a, b) => Math.round((dt(a) - dt(b)) / DAY_MS);
const mondayOf = k => { const d = dt(k); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return key(d); };
const longDay = k => dt(k).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDay = k => dt(k).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const monthYear = k => dt(k).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const mmss = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

/* ---------- storage ---------- */
const KEY = 'taper.v1';
let storageOK = true;
const fresh = () => ({
  v: 1, created: key(),
  settings: { ...DEFAULTS },
  weights: [], measures: [], sessions: [], active: null,
  food: {}, customFoods: [], recent: [], water: {}, habits: {}, checks: {},
  photos: [], videos: {}, milestones: [],
  formSets: [], posture: [], coachLog: [], deload: null, snooze: {},
  profile: { tagline: 'Skinny to strong, one rep at a time.', bio: '', links: { instagram: '', github: '', linkedin: '', website: '', email: '' } },
  lastBackup: null
});
function migrate(d) {
  const f = fresh();
  const out = { ...f, ...d };
  out.settings = { ...f.settings, ...(d.settings || {}) };
  out.profile = { ...f.profile, ...(d.profile || {}) };
  out.profile.links = { ...f.profile.links, ...((d.profile || {}).links || {}) };
  return out;
}
let db;
try {
  const raw = localStorage.getItem(KEY);
  db = raw ? migrate(JSON.parse(raw)) : fresh();
} catch (e) { storageOK = false; db = fresh(); }
const S = () => db.settings;

let saveTimer = 0;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 200); }
function flush() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(db)); storageOK = true; }
  catch (e) { storageOK = false; toast('Could not save. Export a backup from Settings.'); }
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* IndexedDB: progress and posture photos ('photos') and form-coach skeleton replays ('coach') */
const idb = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      if (this.db) return res(this.db);
      if (!window.indexedDB) return rej(new Error('no idb'));
      const r = indexedDB.open('taper', 2);
      r.onupgradeneeded = () => { ['photos', 'coach'].forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }); };
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn, store = 'photos') {
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); const st = t.objectStore(store); const rq = fn(st);
      t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  put(k, v) { return this.tx('readwrite', s => s.put(v, k)); },
  get(k) { return this.tx('readonly', s => s.get(k)); },
  del(k) { return this.tx('readwrite', s => s.delete(k)); },
  cput(k, v) { return this.tx('readwrite', s => s.put(v, k), 'coach'); },
  cget(k) { return this.tx('readonly', s => s.get(k), 'coach'); },
  cdel(k) { return this.tx('readwrite', s => s.delete(k), 'coach'); },
  async all(store = 'photos') { const d = await this.open(); return new Promise((res, rej) => { const o = {}; const t = d.transaction(store); const c = t.objectStore(store).openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { o[cur.key] = cur.value; cur.continue(); } else res(o); }; c.onerror = () => rej(c.error); }); },
  async clear() { await this.tx('readwrite', s => s.clear()); await this.tx('readwrite', s => s.clear(), 'coach'); }
};

/* ---------- icons ---------- */
const IC = {
  today: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  train: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
  plan: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  food: '<path d="M4 11h16a8 8 0 0 1-16 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  body: '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
  progress: '<path d="M4 19V5M4 19h16M8 15l4-5 3 3 5-7"/>',
  guide: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  ext: '<path d="M7 17L17 7M9 7h8v8"/>',
  timer: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M9 3h6"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  print: '<path d="M7 9V4h10v5M7 17H4v-6h16v6h-3M7 14h10v6H7z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  star: '<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
};
const ico = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const MARK = '<svg class="mark" viewBox="0 0 28 28" aria-hidden="true"><path d="M3 5l11 18L25 5" /><path d="M9 5l5 8.2L19 5" /></svg>';

/* ---------- toast, dialog ---------- */
let toastT = 0;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
}
const dlg = () => $('#dlg');
let dlgClose = null;
function openDlg(html, cls = '', onClose = null) {
  const d = dlg(); d.className = cls; d.innerHTML = `<div class="sheet">${html}</div>`;
  dlgClose = onClose;
  if (!d.open) d.showModal();
  const first = $('[autofocus]', d); if (first) first.focus();
}
function closeDlg() { const d = dlg(); if (d.open) d.close(); }
function initDialog() {
  const d = dlg();
  d.addEventListener('click', e => { if (e.target === d) closeDlg(); });
  d.addEventListener('close', () => { const f = dlgClose; dlgClose = null; if (f) f(); });
}
function confirmDlg(msg, yesLabel, onYes, danger = false) {
  window.__yes = () => { closeDlg(); onYes(); };
  openDlg(`<h3 class="dlg-h">${esc(msg)}</h3><div class="row end gap"><button class="btn ghost" data-act="close">Cancel</button><button class="btn ${danger ? 'danger' : 'solid'}" onclick="__yes()">${esc(yesLabel)}</button></div>`, 'small');
}

/* ---------- charts (hand-written SVG) ---------- */
function niceTicks(lo, hi, n = 4) {
  const span = hi - lo || 1; const raw = span / n; const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
  const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step; const t = [];
  for (let v = a; v <= b + 1e-9; v += step) t.push(+v.toFixed(6));
  return t;
}
function lineChart({ series, band, w = 640, h = 230, yPad = 0.5, xTicks, ymin, ymax, ylabel = v => v }) {
  const m = { l: 36, r: 10, t: 10, b: 24 };
  const pts = series.flatMap(s => s.pts); if (band) band.forEach(b => { pts.push([b[0], b[1]], [b[0], b[2]]); });
  if (!pts.length) return '';
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0]));
  let y0 = ymin ?? Math.min(...pts.map(p => p[1])) - yPad, y1 = ymax ?? Math.max(...pts.map(p => p[1])) + yPad;
  if (x1 === x0) x1 = x0 + DAY_MS; if (y1 === y0) y1 = y0 + 1;
  const ty = niceTicks(y0, y1, 4); y0 = Math.min(y0, ty[0]); y1 = Math.max(y1, ty[ty.length - 1]);
  const X = x => m.l + (x - x0) / (x1 - x0) * (w - m.l - m.r), Y = y => h - m.b - (y - y0) / (y1 - y0) * (h - m.t - m.b);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" preserveAspectRatio="xMidYMid meet">`;
  ty.forEach(v => { s += `<line class="gl" x1="${m.l}" x2="${w - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tl" x="${m.l - 6}" y="${Y(v) + 3.5}" text-anchor="end">${ylabel(v)}</text>`; });
  (xTicks || []).forEach(([x, lab]) => { if (x >= x0 && x <= x1) s += `<text class="tl" x="${X(x)}" y="${h - 6}" text-anchor="middle">${esc(lab)}</text>`; });
  if (band && band.length > 1) {
    const top = band.map(b => `${X(b[0])},${Y(b[2])}`).join(' '), bot = band.slice().reverse().map(b => `${X(b[0])},${Y(b[1])}`).join(' ');
    s += `<polygon class="band" points="${top} ${bot}"/>`;
  }
  series.forEach(se => {
    if (se.pts.length > 1) s += `<polyline class="ln ${se.cls || ''}" fill="none" points="${se.pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}"/>`;
    if (se.dots) se.pts.forEach(p => { s += `<circle class="dot ${se.cls || ''}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${se.pts.length > 40 ? 1.8 : 3}"/>`; });
  });
  return s + '</svg>';
}
function barChart(items, { h = 150, w = 520, fmt = v => v } = {}) {
  if (!items.length) return '';
  const max = Math.max(...items.map(i => i.v), 1), bw = (w - 20) / items.length, pad2 = Math.min(10, bw * 0.25);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img">`;
  items.forEach((it, i) => {
    const bh = Math.max(1, (it.v / max) * (h - 36)), x = 10 + i * bw + pad2 / 2;
    s += `<rect class="bar ${it.cls || ''}" x="${x}" y="${h - 22 - bh}" width="${bw - pad2}" height="${bh}"/>`;
    s += `<text class="tl" x="${x + (bw - pad2) / 2}" y="${h - 7}" text-anchor="middle">${esc(it.label)}</text>`;
    if (it.v) s += `<text class="tl val" x="${x + (bw - pad2) / 2}" y="${h - 26 - bh}" text-anchor="middle">${esc(fmt(it.v))}</text>`;
  });
  return s + '</svg>';
}
function sparkline(vals, w = 110, h = 30) {
  if (vals.length < 2) return '<svg class="spark" viewBox="0 0 110 30"></svg>';
  const lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1;
  const p = vals.map((v, i) => `${2 + i / (vals.length - 1) * (w - 4)},${h - 3 - (v - lo) / sp * (h - 6)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}"><polyline fill="none" points="${p}"/></svg>`;
}

/* ==================================================================
   Domain logic
   ================================================================== */
const today = () => key();
const startKey = () => S().startDate || DEFAULTS.startDate;
const hasStarted = (k = today()) => k >= startKey();
const daysToStart = () => diffDays(startKey(), today());
const monthsSinceStart = (k = today()) => Math.max(0, diffDays(k, startKey()) / 30.44);
function currentPhaseId() {
  if (S().phase) return S().phase;
  const m = monthsSinceStart(); return m >= 18 ? 3 : m >= 6 ? 2 : 1;
}
const phaseOf = id => PROGRAMS.find(p => p.id === id) || PROGRAMS[0];
function planFor(k = today(), phaseId = currentPhaseId()) {
  const p = phaseOf(phaseId); const dk = p.weekdays[dt(k).getDay()];
  return dk ? { phase: p, dk, ...p.days[dk] } : { phase: p, dk: null };
}
function programWeek() { return hasStarted() ? Math.floor(diffDays(today(), startKey()) / 7) + 1 : 0; }
const sessionsOn = k => db.sessions.filter(s => s.date === k);
const exKnown = id => EX[id] || null;
const exName = id => (EX[id] ? EX[id].name : (db.customEx && db.customEx[id]) || id);

function doneSets(entry) { return (entry.sets || []).filter(s => s.done && num(s.r) > 0); }
function e1rm(w, r) { if (!(w > 0) || !(r > 0) || r > 12) return 0; return r === 1 ? w : w * (1 + r / 30); }
function sessionVolume(s) {
  let v = 0;
  s.entries.forEach(e => { const x = EX[e.ex]; if (x && x.time) return; doneSets(e).forEach(t => { const w = num(t.w); if (w > 0) v += w * num(t.r); }); });
  return v;
}
function sessionSetCount(s) { return s.entries.reduce((a, e) => a + doneSets(e).length, 0); }

/* history of an exercise: newest first */
function history(exId) {
  const out = [];
  db.sessions.slice().sort((a, b) => (b.date + (b.endedAt || 0)).localeCompare(a.date + (a.endedAt || 0))).forEach(s => {
    s.entries.forEach(e => { if (e.ex === exId) { const ds = doneSets(e); if (ds.length) out.push({ date: s.date, sets: ds }); } });
  });
  return out;
}
function bestE1rm(exId, beforeDate) {
  let best = 0;
  db.sessions.forEach(s => { if (beforeDate && s.date >= beforeDate) return; s.entries.forEach(e => { if (e.ex === exId) doneSets(e).forEach(t => { best = Math.max(best, e1rm(num(t.w), num(t.r))); }); }); });
  return best;
}
/* progressive overload hint from last time */
function hintFor(exId, lo, hi) {
  const x = EX[exId]; const h = history(exId)[0];
  if (!h) return null;
  const sets = h.sets; const topW = Math.max(...sets.map(t => num(t.w) || 0));
  const allTop = sets.length >= 2 && sets.every(t => num(t.r) >= hi);
  const last = sets.map(t => (x && x.time) ? `${num(t.r)}s` : `${fmtN(num(t.w) || 0)}x${num(t.r)}`).join(', ');
  let next, tip;
  if (x && x.time) { next = null; tip = allTop ? 'You hit the top. Add 5 seconds.' : `Aim for ${hi} seconds on every set.`; }
  else if (x && x.bw === 'assist') { const nw = Math.max(0, topW - 5); next = allTop ? nw : topW; tip = allTop ? `Hit ${hi} reps on every set. Reduce assistance to ${fmtN(nw)} kg.` : `Aim for ${hi} reps on every set, then reduce assistance.`; }
  else { const st = x ? x.step : 2.5; next = allTop ? topW + st : topW; tip = allTop ? `You hit ${hi} reps on every set. Try ${fmtN(next)} kg.` : `Aim for ${hi} reps on every set, then add ${fmtN(st)} kg.`; }
  return { last, next, tip, date: h.date, sets };
}
function weekRange(k) { const m = mondayOf(k); return [m, addDays(m, 6)]; }
function weeklySets(mondayKey) {
  const out = {};
  const end = addDays(mondayKey, 6);
  db.sessions.forEach(s => { if (s.date < mondayKey || s.date > end) return; s.entries.forEach(e => { const x = EX[e.ex]; if (!x) return; out[x.g] = (out[x.g] || 0) + doneSets(e).length; }); });
  return out;
}
function sessionsInWeek(mondayKey) { const end = addDays(mondayKey, 6); return db.sessions.filter(s => s.date >= mondayKey && s.date <= end); }
function plannedInWeek(mondayKey, phaseId = currentPhaseId()) { return Object.keys(phaseOf(phaseId).weekdays).length; }
function weekStreak() {
  let streak = 0, m = mondayOf(today());
  if (sessionsInWeek(m).length < 3) m = addDays(m, -7);
  while (sessionsInWeek(m).length >= 3) { streak++; m = addDays(m, -7); if (m < addDays(db.created, -14)) break; }
  return streak;
}

/* food */
function foodAmount(f, amt) { const k = amt / f.size; return { k: f.k * k, p: f.p * k, f: f.f * k, c: f.c * k }; }
const allFoods = () => [...db.customFoods, ...FOODS];
const findFood = id => FOOD[id] || db.customFoods.find(f => f.id === id);
function dayFood(k) { return db.food[k] || []; }
function totalsOf(list) { return list.reduce((a, e) => ({ k: a.k + e.k, p: a.p + e.p, f: a.f + e.f, c: a.c + e.c }), { k: 0, p: 0, f: 0, c: 0 }); }
const dayTotals = k => totalsOf(dayFood(k));
const slotFat = (k, slot) => totalsOf(dayFood(k).filter(e => e.slot === slot)).f;
const waterOn = k => db.water[k] || 0;
const habitOn = k => db.habits[k] || {};

/* weight */
const sortedWeights = () => db.weights.slice().sort((a, b) => a.d.localeCompare(b.d));
function latestWeight() { const w = sortedWeights(); return w.length ? w[w.length - 1] : null; }
function avgWeight(endKey, days = 7) {
  const lo = addDays(endKey, -(days - 1)); const v = db.weights.filter(w => w.d >= lo && w.d <= endKey).map(w => w.kg);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
/* kg per week from weekly averages */
function weeklyRate() {
  const end = today(); const a = avgWeight(end, 7), b = avgWeight(addDays(end, -7), 7), c = avgWeight(addDays(end, -14), 7);
  if (a != null && b != null) return { rate: a - b, prev: c != null ? b - c : null, avg: a };
  return null;
}
function corridorAt(months) {
  for (let i = 1; i < CORRIDOR.length; i++) {
    const [m0, l0, h0] = CORRIDOR[i - 1], [m1, l1, h1] = CORRIDOR[i];
    if (months <= m1) { const t = (months - m0) / (m1 - m0); return [l0 + (l1 - l0) * t, h0 + (h1 - h0) * t]; }
  }
  const last = CORRIDOR[CORRIDOR.length - 1]; return [last[1], last[2]];
}
function bmi(kg) { const h = S().heightCm / 100; return kg / (h * h); }

/* ---------- rest timer, audio, wake lock ---------- */
const timer = { end: 0, total: 0, iv: 0, ctx: null };
function beep() {
  try {
    timer.ctx = timer.ctx || new (window.AudioContext || window.webkitAudioContext)();
    const c = timer.ctx; [0, 0.22, 0.44].forEach((t, i) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.18);
      o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.2);
    });
  } catch (e) { /* audio is optional */ }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
function startRest(sec) {
  if (!(sec > 0)) return;
  try { timer.ctx = timer.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (timer.ctx.state === 'suspended') timer.ctx.resume(); } catch (e) { /* ignore */ }
  timer.total = sec; timer.end = Date.now() + sec * 1000;
  $('#rest').hidden = false; $('#rest').classList.remove('done');
  if (!timer.iv) timer.iv = setInterval(tickRest, 250);
  tickRest();
}
function stopRest() { clearInterval(timer.iv); timer.iv = 0; $('#rest').hidden = true; }
function tickRest() {
  const left = Math.ceil((timer.end - Date.now()) / 1000);
  const el = $('#rest'); if (!el) return;
  $('#restTime').textContent = mmss(Math.max(0, left));
  $('#restBar').style.transform = `scaleX(${clamp(1 - (timer.end - Date.now()) / (timer.total * 1000), 0, 1)})`;
  if (left <= 0) {
    clearInterval(timer.iv); timer.iv = 0; el.classList.add('done'); $('#restTime').textContent = 'Go';
    beep(); setTimeout(() => { if (!timer.iv) el.hidden = true; }, 4000);
  }
}
let wakeLock = null;
async function syncWake() {
  try {
    if (!navigator.wakeLock) return;
    if (db.active && S().wake && !document.hidden) { if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } }
    else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* not supported or denied */ }
}
document.addEventListener('visibilitychange', syncWake);

/* ---------- backup ---------- */
function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
async function exportAll() {
  let photos = {}, coach = {}; try { photos = await idb.all(); coach = await idb.all('coach'); } catch (e) { /* no photos */ }
  const payload = { app: 'taper', version: 1, exported: new Date().toISOString(), data: db, photos, coach };
  download(`taper-backup-${today()}.json`, new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  db.lastBackup = today(); save(); toast('Backup downloaded'); if (typeof render === 'function') render();
}
async function importAll(file) {
  try {
    const p = JSON.parse(await file.text());
    if (p.app !== 'taper' || !p.data) throw new Error('Not a Taper backup');
    db = migrate(p.data); flush();
    try { await idb.clear(); for (const [k, v] of Object.entries(p.photos || {})) await idb.put(k, v); for (const [k, v] of Object.entries(p.coach || {})) await idb.cput(k, v); } catch (e) { /* ignore */ }
    toast('Backup restored'); applyTheme(); render();
  } catch (e) { toast('That file could not be read as a Taper backup'); }
}
function exportCsv() {
  const rows = [['date', 'session', 'exercise', 'set', 'weight_kg', 'reps_or_seconds']];
  db.sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(s => s.entries.forEach(e => doneSets(e).forEach((t, i) => rows.push([s.date, s.title, exName(e.ex), i + 1, t.w, t.r]))));
  download(`taper-workouts-${today()}.csv`, new Blob([rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }));
}
function applyTheme() {
  const t = S().theme; const r = document.documentElement;
  if (t === 'light' || t === 'dark') r.dataset.theme = t; else delete r.dataset.theme;
  const dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#121210' : '#efebe3';
}
