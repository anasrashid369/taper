/* ==================================================================
   Shell, router, events, start-up
   ================================================================== */
const NAV = [['today', 'Today'], ['train', 'Train'], ['plan', 'Plan'], ['food', 'Food'], ['body', 'Body'], ['progress', 'Progress'], ['coach', 'Coach'], ['guide', 'Guide'], ['me', 'Me']];
const VIEWS = { today: viewToday, train: viewTrain, plan: viewPlan, food: viewFood, body: viewBody, progress: viewProgress, coach: viewCoach, guide: viewGuide, me: viewMe, settings: viewSettings };
const TAB_MAIN = ['today', 'train', 'food', 'body'];
let lastRoute = null;

const currentRoute = () => { const h = location.hash.replace(/^#\/?/, '').split('?')[0]; return VIEWS[h] ? h : 'today'; };

function buildShell() {
  $('#rail').innerHTML = `<a class="brand" href="#/today" aria-label="Taper, home">${MARK}<span>Taper</span></a>
    <nav class="nav" aria-label="Main">${NAV.map(([id, n], i) => `<a href="#/${id}" data-r="${id}"><span class="n">${pad(i + 1)}</span><span>${n}</span></a>`).join('')}</nav>
    <div class="rail-foot" id="railfoot"></div>`;
  $('#tabs').innerHTML = TAB_MAIN.map(id => `<a href="#/${id}" data-r="${id}">${ico(id)}<span>${NAV.find(n => n[0] === id)[1]}</span></a>`).join('') +
    `<button data-act="more" data-r="more" aria-label="More">${ico('more')}<span>More</span></button>`;
}
function railFoot() {
  const ph = phaseOf(currentPhaseId());
  $('#railfoot').innerHTML = `<div><div class="eyebrow" style="margin-bottom:8px">${hasStarted() ? `Week ${programWeek()}` : 'Pre-season'}</div><div class="big">${hasStarted() ? 'Phase ' + ph.id : daysToStart() + ' days'}</div><div style="margin-top:4px">${hasStarted() ? esc(ph.name) : 'until the gym starts'}</div></div>
    <a class="link" href="#/settings" style="font-weight:500">Settings</a>`;
}
ACT.more = () => openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">More</h3>${closeBtn}</div><div class="stack" style="gap:0">${[['plan', 'Plan', 'The programme and exercise library'], ['progress', 'Progress', 'Strength, volume, consistency'], ['coach', 'Coach', 'Form check, posture, weekly review'], ['guide', 'Guide', 'Food, form, cramps, face and neck'], ['me', 'Me', 'Your profile and journey'], ['settings', 'Settings', 'Targets, theme, backups']].map(([id, n, d]) => `<a href="#/${id}" data-act="close" class="lib-item" style="text-decoration:none"><div><b style="font:400 26px var(--serif)">${n}</b><div class="note">${d}</div></div>${ico('right')}</a>`).join('')}</div>`, 'small');

function setActiveNav(r) {
  $$('[data-r]').forEach(a => { if (a.dataset.r === r || (a.dataset.r === 'more' && !TAB_MAIN.includes(r) && r !== undefined)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const rail = $$('#rail [data-r]'); rail.forEach(a => { if (a.dataset.r === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const tabs = $$('#tabs [data-r]'); tabs.forEach(a => { const on = a.dataset.r === r || (a.dataset.r === 'more' && !TAB_MAIN.includes(r)); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function render() {
  const r = currentRoute(), changed = r !== lastRoute, y = scrollY;
  const html = VIEWS[r]();
  const paint = () => { $('#view').innerHTML = html; setActiveNav(r); railFoot(); hydratePhotos(); tickElapsed(); if (changed) scrollTo(0, 0); else scrollTo(0, y); };
  document.title = (r === 'today' ? 'Taper' : NAV.concat([['settings', 'Settings']]).find(n => n[0] === r)[1] + ' / Taper');
  if (changed && lastRoute && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(paint); else paint();
  lastRoute = r; if (typeof coachRoute === 'function') coachRoute(r);
}
addEventListener('hashchange', () => { if (dlg().open) closeDlg(); if (typeof R !== 'undefined' && R) closeRun(); render(); });

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const f = ACT[el.dataset.act]; if (f) f(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const el = e.target.closest('[data-inp]'); if (el && INP[el.dataset.inp]) INP[el.dataset.inp](el.value, el);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-chg]'); if (el && CHG[el.dataset.chg]) { CHG[el.dataset.chg](el.value, el, e); return; }
  const el2 = e.target.closest('[data-inp]'); if (el2 && CHG[el2.dataset.inp]) CHG[el2.dataset.inp](el2.value, el2, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('#wToday')) ACT.logweight();
  if (e.key === 'Enter' && e.target.matches('#wKg')) ACT.addweight();
  if (e.key === 'Enter' && e.target.matches('#amt')) ACT.savefood();
});

/* elapsed workout clock */
function tickElapsed() {
  const el = $('#elapsed'); if (!el || !db.active) return;
  const s = Math.max(0, Math.floor((Date.now() - db.active.startedAt) / 1000)), h = Math.floor(s / 3600);
  el.textContent = h ? `${h}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}` : mmss(s);
}
setInterval(tickElapsed, 1000);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* test hook, only with ?debug in the address */
if (/[?&]debug\b/.test(location.search)) window.__taper = { Engine, simSet, simFrame, analyseSet, postureMetrics, get R() { return R; }, db: () => db, idb };

/* ---------- start ---------- */
(function init() {
  initDialog();
  applyTheme(); buildShell();
  if (!location.hash) location.hash = '#/today';
  render(); syncWake();
  setTimeout(maybeOnboard, 250);
})();
