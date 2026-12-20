/* ==================================================================
   Views part 1: exercise info, Today, Train (logger), Plan
   ================================================================== */
const ACT = {}, CHG = {}, INP = {};
const ui = { planTab: 'prog', planPhase: null, libQ: '', libArea: 'All', foodDate: null, pickSlot: 'breakfast', bodyTab: 'weight', guideQ: '', trainQ: '' };
const yt = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const restFor = id => { const x = EX[id]; return !x ? 90 : x.kind === 'compound' ? 150 : x.kind === 'isolation' ? 75 : x.kind === 'core' ? 60 : 45; };
const repsLabel = (lo, hi) => lo === hi ? `${lo}` : `${lo}-${hi}`;
const closeBtn = '<button class="btn icon sm ghost" data-act="close" aria-label="Close">' + ico('x') + '</button>';
ACT.close = () => closeDlg();

/* ---------------- exercise info ---------------- */
function exInfoHtml(id) {
  const x = EX[id]; if (!x) return '<p>Exercise not found.</p>';
  const mine = db.videos[id]; const h = history(id)[0]; const best = bestE1rm(id);
  return `
  <div class="dlg-top"><div><div class="eyebrow">${esc(x.area)} / ${esc(x.kind)}</div><h3 class="dlg-h" style="margin:8px 0 0">${esc(x.name)}</h3></div>${closeBtn}</div>
  <div class="row wrap gap" style="margin-bottom:16px"><span class="chip">${esc(x.muscles)}</span><span class="chip">${esc(x.equip)}</span></div>
  <ol class="steps">${x.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
  <div class="two" style="margin-top:20px">
    <div><div class="label">Cues</div><ul class="bullets">${x.cues.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
    <div><div class="label">Avoid</div><ul class="bullets bad">${x.mistakes.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  </div>
  ${h ? `<hr class="rule"><div class="note">Last time (${shortDay(h.date)}): <b class="mono">${h.sets.map(t => x.time ? num(t.r) + 's' : fmtN(num(t.w) || 0) + 'x' + num(t.r)).join(', ')}</b>${best ? ` &middot; best estimated max <b class="mono">${fmtN(best)} kg</b>` : ''}</div>` : ''}
  <div class="vid">
    ${mine ? `<a class="btn accent" href="${esc(mine)}" target="_blank" rel="noopener noreferrer">${ico('play')} My saved video</a>` : ''}
    <a class="btn ${mine ? 'ghost' : 'accent'}" href="${yt(x.name + ' proper form tutorial')}" target="_blank" rel="noopener noreferrer">${ico('play')} Form tutorial</a>
    <a class="btn ghost" href="${yt(x.name + ' common mistakes')}" target="_blank" rel="noopener noreferrer">${ico('ext')} Common mistakes</a>
  </div>
  <p class="note" style="margin-top:10px">These open a YouTube search, so you always get current videos. Found one you like? Save it here and it becomes your main link.</p>
  <div class="row gap" style="margin-top:8px"><input id="vidIn" class="inp" placeholder="Paste a YouTube link" value="${esc(mine || '')}" inputmode="url"><button class="btn solid" data-act="savevid" data-ex="${esc(id)}">Save</button></div>
  ${x.alt && x.alt.length ? `<hr class="rule"><div class="label" style="margin-bottom:8px">Swaps you can use instead</div><div class="row wrap gap">${x.alt.map(a => `<button class="chip" data-act="info" data-ex="${esc(a)}">${esc(exName(a))}</button>`).join('')}</div>` : ''}`;
}
ACT.info = d => openDlg(exInfoHtml(d.ex), 'wide');
ACT.savevid = d => {
  const v = ($('#vidIn').value || '').trim();
  if (!v) { delete db.videos[d.ex]; save(); toast('Link removed'); }
  else if (!/^https?:\/\//i.test(v)) { toast('Paste a full link that starts with https://'); return; }
  else { db.videos[d.ex] = v; save(); toast('Video saved'); }
  openDlg(exInfoHtml(d.ex), 'wide');
};

/* ---------------- Today ---------------- */
function weekStrip() {
  const m = mondayOf(today()); const ph = currentPhaseId(); let s = '<div class="week">';
  for (let i = 0; i < 7; i++) {
    const k = addDays(m, i), pl = planFor(k, ph), done = sessionsOn(k)[0];
    const cls = ['d', pl.dk ? 'plan' : '', done ? 'done' : '', k === today() ? 'today' : ''].join(' ');
    s += `<div class="${cls}"><span class="wd">${WD[dt(k).getDay()]}</span><span class="dot">${done ? ico('check') : ''}</span><span class="t">${esc(done ? done.title : pl.dk ? pl.title : 'Rest')}</span></div>`;
  }
  return s + '</div>';
}
function sessionCard() {
  const k = today(), pl = planFor(k), done = sessionsOn(k)[0];
  if (db.active) {
    const a = db.active, n = a.entries.reduce((s, e) => s + doneSets(e).length, 0), t = a.entries.reduce((s, e) => s + e.sets.length, 0);
    return `<div class="card invert session-card"><div class="eyebrow">Session in progress</div><h2 class="title">${esc(a.title)}</h2>
      <div class="muted">${n} of ${t} sets logged. Started ${new Date(a.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.</div>
      <div class="row gap"><a class="btn solid" href="#/train">${ico('play')} Resume session</a></div></div>`;
  }
  if (done) {
    return `<div class="card invert session-card"><div class="eyebrow">Done today</div><h2 class="title">${esc(done.title)}</h2>
      <div class="muted mono">${sessionSetCount(done)} sets &middot; ${thousands(sessionVolume(done))} kg lifted &middot; ${mmss(Math.max(0, ((done.endedAt || 0) - (done.startedAt || 0)) / 1000))} min</div>
      <div class="row gap wrap"><a class="btn solid" href="#/train">View history</a></div></div>`;
  }
  if (!hasStarted()) {
    const first = nextTrainingDay();
    return `<div class="card invert session-card"><div class="eyebrow">Gym starts ${shortDay(startKey())}</div>
      <h2 class="title">${first ? esc(first.title) : 'Upper 1'}</h2>
      <div class="muted">${daysToStart()} days to go. Your first session is ${first ? shortDay(first.date) : 'on the start date'}. Use the time to eat the plan and finish the checklist below.</div>
      <div class="row gap wrap"><a class="btn solid" href="#/plan">${ico('plan')} See the programme</a><button class="btn ghost" data-act="start" data-dk="${first ? first.dk : 'u1'}">Try a session now</button></div></div>`;
  }
  if (!pl.dk) {
    return `<div class="card invert session-card"><div class="eyebrow">Rest day</div><h2 class="title">Recover and eat.</h2>
      <div class="muted">Walk for 20 minutes if you like, hit your calories and protein, and sleep 7-9 hours. This is when the muscle is built.</div>
      <div class="row gap wrap"><a class="btn solid" href="#/train">${ico('train')} Train anyway</a><a class="btn ghost" href="#/food">Log food</a></div></div>`;
  }
  const exs = pl.ex.map(r => `<li><span>${esc(exName(r[0]))}</span><span class="mono">${r[1]}x${repsLabel(r[2], r[3])}</span></li>`).join('');
  return `<div class="card invert session-card"><div class="row between"><div class="eyebrow">Today &middot; ${esc(pl.phase.name)}</div><span class="chip" style="color:inherit;border-color:color-mix(in oklab,var(--on-ink) 35%,transparent)">about ${Math.round(pl.ex.reduce((s, r) => s + r[1], 0) * 2.6 + 8)} min</span></div>
    <div><h2 class="title">${esc(pl.title)}</h2><div class="muted" style="margin-top:6px">${esc(pl.focus)}</div></div>
    <ul class="ex-list">${exs}</ul>
    <div class="row gap wrap"><button class="btn accent" data-act="start" data-dk="${pl.dk}">${ico('play')} Start session</button><a class="btn ghost" href="#/train">Other sessions</a></div></div>`;
}
function nextTrainingDay() {
  let k = hasStarted() ? today() : startKey();
  for (let i = 0; i < 8; i++) { const pl = planFor(k, S().phase || 1); if (pl.dk) return { ...pl, date: k }; k = addDays(k, 1); }
  return null;
}
function fuelCard() {
  const k = today(), t = dayTotals(k), s = S();
  const pct = (v, m) => clamp(v / m * 100, 0, 100);
  const left = Math.max(0, s.kcal - t.k), pLeft = Math.max(0, s.protein - t.p);
  return `<div class="card"><div class="card-h"><span>Fuel today</span><a class="link" href="#/food">Log food</a></div>
    <div class="big-n">${thousands(t.k)}<small>/ ${thousands(s.kcal)} kcal</small></div>
    <div class="meter acc" style="margin:14px 0 10px"><i style="width:${pct(t.k, s.kcal)}%"></i></div>
    <div class="note">${t.k === 0 ? 'Nothing logged yet. Start with breakfast.' : left > 0 ? `${thousands(left)} kcal to go${pLeft > 0 ? `, and ${Math.round(pLeft)} g more protein.` : '.'}` : 'Calorie target reached.'}</div>
    <div style="margin-top:8px">
      <div class="macro"><b>Protein</b><div class="meter ${t.p >= s.protein ? 'acc' : ''}"><i style="width:${pct(t.p, s.protein)}%"></i></div><span class="v">${Math.round(t.p)} / ${s.protein} g</span></div>
      <div class="macro"><b>Fat</b><div class="meter ${t.f > s.fatMax ? 'over' : ''}"><i style="width:${pct(t.f, s.fatMax)}%"></i></div><span class="v">${Math.round(t.f)} / ${s.fatMax} g</span></div>
      <div class="macro"><b>Carbs</b><div class="meter"><i style="width:${pct(t.c, s.carbs)}%"></i></div><span class="v">${Math.round(t.c)} / ${s.carbs} g</span></div>
    </div></div>`;
}
function waterCard() {
  const k = today(), ml = waterOn(k), per = 250, n = Math.round(S().waterMl / per);
  let b = ''; for (let i = 1; i <= n; i++) b += `<button class="${ml >= i * per ? 'on' : ''}" data-act="water" data-n="${i}" aria-label="${i * per} ml"></button>`;
  return `<div class="card"><div class="card-h"><span>Water</span><span class="mono">${(ml / 1000).toFixed(2).replace(/\.?0+$/, '')} / ${S().waterMl / 1000} L</span></div>
    <div class="water" style="grid-template-columns:repeat(${n <= 12 ? 12 : n},1fr)">${b}</div><div class="note" style="margin-top:10px">Each drop is 250 ml. Drink most of it between meals.</div></div>`;
}
ACT.water = d => { const k = today(), n = +d.n, cur = waterOn(k); db.water[k] = cur >= n * 250 ? (n - 1) * 250 : n * 250; save(); render(); };
function weightCard() {
  const lw = latestWeight(), a7 = avgWeight(today(), 7), s = S();
  const todays = db.weights.find(w => w.d === today());
  const delta = lw ? lw.kg - s.startWeight : 0;
  return `<div class="card"><div class="card-h"><span>Weight</span><a class="link" href="#/body">Charts</a></div>
    <div class="stat-row" style="grid-template-columns:1fr 1fr;margin-bottom:14px">
      <div class="stat"><span class="label">Latest</span><div class="v">${lw ? fmtN(lw.kg) : '-'}<small>kg</small></div></div>
      <div class="stat"><span class="label">7-day avg</span><div class="v">${a7 ? fmtN(a7) : '-'}<small>kg</small></div></div></div>
    <div class="row gap"><input id="wToday" class="inp n" inputmode="decimal" placeholder="Morning kg" value="${todays ? todays.kg : ''}" aria-label="Today's weight in kg"><button class="btn solid" data-act="logweight">${todays ? 'Update' : 'Save'}</button></div>
    ${lw ? `<div class="note" style="margin-top:10px">${delta >= 0 ? '+' : ''}${fmtN(delta)} kg since you started at ${s.startWeight} kg.</div>` : ''}</div>`;
}
ACT.logweight = () => {
  const v = num($('#wToday').value); if (!(v > 30 && v < 200)) { toast('Enter your weight in kg'); return; }
  const e = db.weights.find(w => w.d === today()); if (e) e.kg = v; else db.weights.push({ d: today(), kg: v });
  save(); toast('Weight saved'); render();
};
const HABITS = [['walk', 'Walked 20 minutes or more'], ['tuck', 'Chin tucks (10 reps, hold 5 s)'], ['skin', 'Skincare: cleanser, moisturiser, sunscreen'], ['sched', 'Ate on schedule (no skipped meals)']];
function habitsCard() {
  const k = today(), h = habitOn(k), t = dayTotals(k), s = S();
  const auto = [['Protein target reached', t.p >= s.protein * 0.9, `${Math.round(t.p)} g`], ['Water target reached', waterOn(k) >= s.waterMl, `${(waterOn(k) / 1000).toFixed(1)} L`]];
  const sleepOk = num(h.sleep) >= 7;
  return `<div class="card"><div class="card-h"><span>Daily habits</span></div><div class="check-list">
    ${auto.map(a => `<div class="check-row ${a[1] ? 'on done' : ''}" style="cursor:default"><span class="box ${a[1] ? 'on' : ''}">${ico('check')}</span><span class="t">${a[0]}</span><span class="mono note">${a[2]}</span></div>`).join('')}
    <div class="check-row ${sleepOk ? 'on done' : ''}" style="cursor:default"><span class="box ${sleepOk ? 'on' : ''}">${ico('check')}</span><span class="t">Slept 7 hours or more</span><input class="inp n" style="width:76px;min-height:36px" inputmode="decimal" placeholder="hours" value="${esc(h.sleep ?? '')}" data-inp="sleep" aria-label="Hours slept"></div>
    ${HABITS.map(([id, n]) => `<button class="check-row ${h[id] ? 'on done' : ''}" data-act="habit" data-h="${id}"><span class="box ${h[id] ? 'on' : ''}">${ico('check')}</span><span class="t">${n}</span><span></span></button>`).join('')}
  </div></div>`;
}
ACT.habit = d => { const k = today(); db.habits[k] = db.habits[k] || {}; db.habits[k][d.h] = !db.habits[k][d.h]; save(); render(); };
INP.sleep = v => { const k = today(); db.habits[k] = db.habits[k] || {}; db.habits[k].sleep = v; save(); };
CHG.sleep = () => render();

function prestartCard() {
  const items = PRESTART, done = items.filter(i => db.checks[i[0]]).length;
  return `<div class="card"><div class="card-h"><span>Before you start</span><span class="mono">${done} / ${items.length}</span></div>
    <div class="check-list">${items.map(([id, t]) => `<button class="check-row ${db.checks[id] ? 'on done' : ''}" data-act="check" data-c="${id}"><span class="box ${db.checks[id] ? 'on' : ''}">${ico('check')}</span><span class="t">${esc(t)}</span><span></span></button>`).join('')}</div></div>`;
}
ACT.check = d => { db.checks[d.c] = !db.checks[d.c]; save(); render(); };
const SETUP_LAST = 14;
function banners() {
  let s = '';
  if (!storageOK) s += `<div class="banner"><span><b>Saving is blocked in this browser.</b> Your data will be lost when you close the tab. Open this file in a normal browser window, or export backups often.</span><button class="btn sm solid" data-act="export">Export backup</button></div>`;
  if (isDeload()) s += `<div class="banner calm"><span><b>Deload week.</b> Fewer sets and lighter weights until ${esc(shortDay(db.deload.to))}. Recover, then come back stronger.</span><button class="btn sm ghost" data-act="enddeload">End deload</button></div>`;
  const has = db.sessions.length || db.weights.length > 3;
  const old = db.lastBackup ? diffDays(today(), db.lastBackup) > SETUP_LAST : true;
  if (has && old) s += `<div class="banner"><span><b>Back up your data.</b> It lives only in this browser. ${db.lastBackup ? `Last backup ${diffDays(today(), db.lastBackup)} days ago.` : 'You have never exported a backup.'}</span><button class="btn sm solid" data-act="export">${ico('download')} Export backup</button></div>`;
  return s;
}
ACT.export = () => exportAll();

function viewToday() {
  const k = today(), s = S(), hr = new Date().getHours();
  const greet = hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const wk = programWeek(), ph = phaseOf(currentPhaseId());
  const sub = hasStarted() ? `Week ${wk} &middot; Phase ${ph.id}: ${esc(ph.name)}` : `${daysToStart()} days until the gym starts`;
  const tip = TIPS[(diffDays(k, '2026-01-01')) % TIPS.length];
  const stk = weekStreak();
  return `<div class="page">
    <div class="head"><div><div class="eyebrow">${esc(longDay(k))} &middot; ${sub}</div><h1 class="display">${greet}, <em>${esc(s.name)}</em>.</h1></div></div>
    ${banners()}
    <div class="grid g-main flow">
      <div class="stack">
        <div style="--o:1">${sessionCard()}</div>
        <div style="--o:6">${reviewToday()}</div>
        <div class="card" style="--o:3"><div class="card-h"><span>This week</span><span class="mono">${sessionsInWeek(mondayOf(k)).length} / ${plannedInWeek(mondayOf(k))} sessions${stk ? ` &middot; ${stk} week streak` : ''}</span></div>${weekStrip()}</div>
        <div style="--o:8">${!hasStarted() ? prestartCard() : ''}</div>
        <div style="--o:7">${habitsCard()}</div>
      </div>
      <div class="stack">
        <div style="--o:2">${fuelCard()}</div>
        <div style="--o:4">${waterCard()}</div>
        <div style="--o:5">${weightCard()}</div>
        <div class="card flat" style="--o:9"><div class="card-h"><span>Tip of the day</span></div><p class="tip">${esc(tip)}</p></div>
      </div>
    </div></div>`;
}

/* ---------------- Train ---------------- */
function mkEntry(row, neck) {
  const [ex, sets, lo, hi, note] = row, x = EX[ex] || {}, h = hintFor(ex, lo, hi);
  const rows = [];
  for (let i = 0; i < sets; i++) {
    const prev = h ? h.sets[Math.min(i, h.sets.length - 1)] : null;
    let w = '', r = String(lo);
    if (x.time) { r = prev ? String(num(prev.r)) : String(lo); }
    else {
      if (h && h.next != null) w = fmtN(h.next); else if (prev) w = fmtN(num(prev.w) || 0);
      if (prev) r = (h && h.next != null && num(prev.w) < h.next) ? String(lo) : String(num(prev.r));
      if (w === '0') w = '';
    }
    rows.push({ w, r, done: false });
  }
  return { id: uid(), ex, lo, hi, note: note || '', neck: !!neck, sets: rows };
}
ACT.start = d => {
  if (db.active) { location.hash = '#/train'; return; }
  const ph = d.phase ? +d.phase : currentPhaseId(), p = phaseOf(ph), day = d.dk && p.days[d.dk];
  let entries = [], title = 'Free session', focus = 'Pick your own exercises';
  if (day) { entries = day.ex.map(r => mkEntry(r)); if (day.neck) entries = entries.concat(NECK_BLOCK.map(r => mkEntry(r, true))); title = day.title; focus = day.focus; }
  if (isDeload()) { entries.forEach(e => { if (e.neck) return; const x = EX[e.ex] || {}; e.sets = e.sets.slice(0, Math.max(2, Math.ceil(e.sets.length * 0.6))); if (!x.time) e.sets.forEach(t => { const w = num(t.w); if (w > 0) t.w = fmtN(Math.round(w * 0.9 / (x.step || 2.5)) * (x.step || 2.5)); }); e.note = ('Deload: fewer sets, about 10% lighter. ' + (e.note || '')).trim(); }); focus = 'Deload week. ' + focus; }
  db.active = { id: uid(), date: today(), startedAt: Date.now(), phase: ph, dk: d.dk || '', title, focus, entries, note: '' };
  save(); syncWake(); location.hash = '#/train'; render();
};
function setRow(e, s, i) {
  const x = EX[e.ex] || {}; const t = x.time;
  const wl = x.bw === 'assist' ? 'assist kg' : x.bw === 'added' ? '+ kg' : 'kg';
  return `<div class="set ${t ? 't' : ''} ${s.done ? 'done' : ''}" data-e="${e.id}" data-i="${i}">
    <span class="i">${i + 1}</span>
    ${t ? '' : `<input class="inp n" inputmode="decimal" data-inp="setw" data-e="${e.id}" data-i="${i}" value="${esc(s.w)}" placeholder="${wl}" aria-label="Set ${i + 1} weight">`}
    <input class="inp n" inputmode="${t ? 'numeric' : 'numeric'}" data-inp="setr" data-e="${e.id}" data-i="${i}" value="${esc(s.r)}" placeholder="${t ? 'sec' : 'reps'}" aria-label="Set ${i + 1} ${t ? 'seconds' : 'reps'}">
    <button class="tick" data-act="tick" data-e="${e.id}" data-i="${i}" aria-label="Mark set ${i + 1} done" aria-pressed="${s.done}">${ico('check')}</button></div>`;
}
function entryCard(e) {
  const x = EX[e.ex] || { name: e.ex, kind: 'isolation', muscles: '' }; const h = hintFor(e.ex, e.lo, e.hi);
  const wl = x.bw === 'assist' ? 'ASSIST KG' : x.bw === 'added' ? 'EXTRA KG' : 'KG';
  return `<article class="card ex-card" id="x-${e.id}">
    <div class="ex-top"><div><h3><button data-act="info" data-ex="${esc(e.ex)}">${esc(x.name)}</button></h3>
      <div class="ex-meta"><span class="chip">${e.sets.length} x ${repsLabel(e.lo, e.hi)}${x.time ? ' sec' : ''}</span><span class="chip">${ico('timer')} ${mmss(restFor(e.ex))} rest</span>${x.muscles ? `<span class="chip">${esc(x.muscles.split(',')[0])}</span>` : ''}</div>
      ${e.note ? `<div class="note" style="margin-top:8px">${esc(e.note)}</div>` : ''}</div>
      <button class="btn icon sm ghost" data-act="info" data-ex="${esc(e.ex)}" aria-label="How to do ${esc(x.name)}">${ico('info')}</button></div>
    ${h ? `<div class="hint"><span class="label">Last ${shortDay(h.date)}</span><b>${esc(h.last)}</b><span>${esc(h.tip)}</span></div>` : `<div class="hint"><span>First time doing this. Start light and focus on form.</span></div>`}
    <div class="sets"><div class="set head ${x.time ? 't' : ''}"><span>Set</span>${x.time ? '' : `<span>${wl}</span>`}<span>${x.time ? 'SEC' : 'REPS'}</span><span></span></div>
      ${e.sets.map((s, i) => setRow(e, s, i)).join('')}</div>
    <div class="ex-foot"><button class="btn sm ghost" data-act="addset" data-e="${e.id}">${ico('plus')} Set</button>
      ${e.sets.length > 1 ? `<button class="btn sm ghost" data-act="rmset" data-e="${e.id}">${ico('minus')} Set</button>` : ''}
      ${coachFor(e.ex) ? `<button class="btn sm ghost" data-act="formcheck" data-e="${e.id}" data-lib="${esc(e.ex)}">${ico('camera')} Form check${e.form ? ` &middot; ${e.form.score}` : ''}</button>` : ''}
      <button class="btn sm ghost" data-act="swap" data-e="${e.id}">${ico('swap')} Swap</button>
      <button class="btn sm ghost" data-act="rmex" data-e="${e.id}">${ico('trash')} Remove</button></div></article>`;
}
function viewLogger() {
  const a = db.active;
  const main = a.entries.filter(e => !e.neck), neck = a.entries.filter(e => e.neck);
  const tot = a.entries.reduce((s, e) => s + e.sets.length, 0), dn = a.entries.reduce((s, e) => s + doneSets(e).length, 0);
  return `<div class="page">
    <div class="logger-head"><div><div class="eyebrow">${esc(a.focus)}</div><div class="row gap" style="margin-top:6px"><b style="font:400 28px var(--serif)">${esc(a.title)}</b></div></div>
      <div class="row gap"><span class="elapsed" id="elapsed">0:00</span><span class="chip" id="prog">${dn}/${tot} sets</span><button class="btn accent sm" data-act="finish">Finish</button></div></div>
    <details class="card tight" style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:600">Warm-up (5 minutes)</summary><ul class="bullets" style="margin-top:10px">${WARMUP.map(w => `<li>${esc(w)}</li>`).join('')}</ul></details>
    ${main.map(entryCard).join('')}
    ${neck.length ? `<div class="sec"><div class="row between"><div><div class="eyebrow">Finisher</div><h2 class="title" style="font-size:30px;margin-top:6px">Neck block</h2></div></div><p class="note" style="margin:6px 0 14px">5-8 minutes. Head weight only for the first 2-3 weeks, slow reps, stop 2-3 reps short of failure. Skip anything that tingles or hurts.</p>${neck.map(entryCard).join('')}</div>` : ''}
    <div class="row gap wrap" style="margin-top:18px"><button class="btn ghost" data-act="addex">${ico('plus')} Add exercise</button></div>
    <div class="card" style="margin-top:18px"><div class="card-h"><span>Session notes</span></div><textarea class="inp" data-inp="snote" placeholder="How did it feel? Any pain, energy, sleep, form notes.">${esc(a.note)}</textarea></div>
    <div class="row gap wrap end" style="margin-top:18px"><button class="btn ghost" data-act="discard">Discard session</button><button class="btn accent" data-act="finish">Finish session</button></div></div>`;
}
const findEntry = id => db.active && db.active.entries.find(e => e.id === id);
INP.setw = (v, el) => { const e = findEntry(el.dataset.e); if (e) { e.sets[+el.dataset.i].w = v; save(); } };
INP.setr = (v, el) => { const e = findEntry(el.dataset.e); if (e) { e.sets[+el.dataset.i].r = v; save(); } };
INP.snote = v => { db.active.note = v; save(); };
function refreshProgress() {
  const a = db.active; if (!a) return;
  const tot = a.entries.reduce((s, e) => s + e.sets.length, 0), dn = a.entries.reduce((s, e) => s + doneSets(e).length, 0);
  const p = $('#prog'); if (p) p.textContent = `${dn}/${tot} sets`;
}
ACT.tick = (d, el) => {
  const e = findEntry(d.e); if (!e) return; const s = e.sets[+d.i];
  s.done = !s.done;
  if (s.done && !(num(s.r) > 0)) { s.r = String(e.lo); const ri = $(`input[data-inp=setr][data-e="${d.e}"][data-i="${d.i}"]`); if (ri) ri.value = s.r; }
  const row = el.closest('.set'); row.classList.toggle('done', s.done); el.setAttribute('aria-pressed', s.done);
  save(); refreshProgress();
  if (s.done && S().restAuto) startRest(restFor(e.ex));
};
ACT.addset = d => { const e = findEntry(d.e), last = e.sets[e.sets.length - 1]; e.sets.push({ w: last ? last.w : '', r: last ? last.r : String(e.lo), done: false }); save(); render(); };
ACT.rmset = d => { const e = findEntry(d.e); if (e.sets.length > 1) { e.sets.pop(); save(); render(); } };
ACT.rmex = d => {
  const e = findEntry(d.e), go = () => { db.active.entries = db.active.entries.filter(x => x.id !== d.e); save(); render(); };
  if (doneSets(e).length) confirmDlg('Remove this exercise and the sets you logged?', 'Remove', go, true); else go();
};
function exPicker(title, onPickAttr, extra = '') {
  return `<div class="dlg-top"><h3 class="dlg-h" style="margin:0">${title}</h3>${closeBtn}</div>${extra}
    <div class="search" style="margin-bottom:10px"><span>${ico('plan')}</span><input id="exq" class="inp" placeholder="Search exercises" data-inp="exq" autofocus></div>
    <div class="food-pick" id="exlist">${exListHtml('', onPickAttr)}</div>`;
}
function exListHtml(q, attr) {
  const t = q.trim().toLowerCase();
  const list = EXERCISES.filter(x => !t || (x.name + ' ' + x.muscles + ' ' + x.area).toLowerCase().includes(t));
  return list.map(x => `<button ${attr} data-ex="${esc(x.id)}"><span><b>${esc(x.name)}</b><span class="meta mono" style="display:block;font-size:12px;color:var(--muted)">${esc(x.area)} &middot; ${esc(x.muscles)}</span></span>${ico('plus')}</button>`).join('') || '<div class="empty">No match.</div>';
}
let exPickAttr = '';
INP.exq = v => { $('#exlist').innerHTML = exListHtml(v, exPickAttr); };
ACT.addex = () => { exPickAttr = 'data-act="pickadd"'; openDlg(exPicker('Add an exercise', exPickAttr)); };
ACT.pickadd = d => {
  const x = EX[d.ex]; const def = x.kind === 'compound' ? [3, 8, 12] : x.kind === 'neck' ? [2, 12, 20] : x.kind === 'core' ? [3, 10, 15] : [3, 10, 15];
  db.active.entries.push(mkEntry([d.ex, def[0], def[1], def[2]], x.kind === 'neck')); save(); closeDlg(); render();
  setTimeout(() => { const el = $('#x-' + db.active.entries[db.active.entries.length - 1].id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
};
ACT.swap = d => {
  const e = findEntry(d.e); if (doneSets(e).length) { toast('Untick the sets you logged before swapping'); return; }
  const x = EX[e.ex], alts = (x && x.alt) || [];
  exPickAttr = `data-act="pickswap" data-target="${e.id}"`;
  openDlg(exPicker('Swap exercise', exPickAttr, alts.length ? `<div class="label" style="margin-bottom:8px">Good swaps for ${esc(x.name)}</div><div class="row wrap gap" style="margin-bottom:14px">${alts.map(a => `<button class="chip" data-act="pickswap" data-target="${e.id}" data-ex="${esc(a)}">${esc(exName(a))}</button>`).join('')}</div>` : ''));
};
ACT.pickswap = d => {
  const i = db.active.entries.findIndex(e => e.id === d.target), old = db.active.entries[i];
  db.active.entries[i] = { ...mkEntry([d.ex, old.sets.length, old.lo, old.hi]), neck: old.neck }; save(); closeDlg(); render();
};
ACT.discard = () => confirmDlg('Discard this session? Nothing you logged will be saved.', 'Discard', () => { db.active = null; stopRest(); save(); syncWake(); render(); }, true);
ACT.finish = () => {
  const a = db.active; const dn = a.entries.reduce((s, e) => s + doneSets(e).length, 0);
  if (!dn) { ACT.discard(); return; }
  const left = a.entries.reduce((s, e) => s + e.sets.length, 0) - dn;
  if (left > 0) confirmDlg(`${left} set${left > 1 ? 's' : ''} not ticked. Finish anyway? Only ticked sets are saved.`, 'Finish', doFinish); else doFinish();
};
function doFinish() {
  const a = db.active, prs = [];
  const entries = a.entries.map(e => ({ ex: e.ex, neck: e.neck, sets: doneSets(e).map(s => ({ w: s.w, r: s.r, done: true })), ...(e.form ? { form: e.form } : {}) })).filter(e => e.sets.length);
  entries.forEach(e => {
    const x = EX[e.ex]; if (!x || x.time) return;
    const prior = bestE1rm(e.ex); let top = null, topV = 0;
    e.sets.forEach(s => { const v = e1rm(num(s.w), num(s.r)); if (v > topV) { topV = v; top = s; } });
    if (top && prior > 0 && topV > prior + 0.01) prs.push({ ex: e.ex, w: num(top.w), r: num(top.r), v: topV, was: prior });
  });
  const s = { id: a.id, date: a.date, startedAt: a.startedAt, endedAt: Date.now(), phase: a.phase, dk: a.dk, title: a.title, note: a.note, entries };
  db.sessions.push(s); db.active = null; stopRest(); save(); syncWake();
  const mins = Math.max(1, Math.round((s.endedAt - s.startedAt) / 60000));
  openDlg(`<div class="eyebrow">Session complete</div><h3 class="dlg-h" style="margin-top:10px">${esc(s.title)}</h3>
    <div class="stat-row" style="margin:18px 0"><div class="stat"><span class="label">Time</span><div class="v">${mins}<small>min</small></div></div><div class="stat"><span class="label">Sets</span><div class="v">${sessionSetCount(s)}</div></div><div class="stat"><span class="label">Volume</span><div class="v">${thousands(sessionVolume(s))}<small>kg</small></div></div></div>
    ${prs.length ? `<div class="label" style="margin-bottom:8px">New personal bests</div>${prs.map(p => `<div class="row between" style="padding:9px 0;border-top:1px solid var(--rule)"><span><b>${esc(exName(p.ex))}</b> <span class="pr-badge">${ico('star')} PR</span></span><span class="mono">${fmtN(p.w)} kg x ${p.r}</span></div>`).join('')}` : '<p class="note">Log the same lifts next time and try to beat today by one rep or a small weight jump.</p>'}
    <div class="row end" style="margin-top:20px"><button class="btn solid" data-act="close">Done</button></div>`, 'small', () => render());
}

function sessionHistory(limit = 14) {
  const list = db.sessions.slice().sort((a, b) => (b.date + b.startedAt).localeCompare(a.date + a.startedAt)).slice(0, limit);
  if (!list.length) return `<div class="empty"><b>No sessions yet.</b>Your finished workouts appear here with every set.</div>`;
  return list.map(s => `<details class="hist"><summary class="sess-row"><span class="mono note">${shortDay(s.date)}</span><span><b>${esc(s.title)}</b><span class="note" style="display:block">${sessionSetCount(s)} sets &middot; ${thousands(sessionVolume(s))} kg</span></span>${ico('down')}</summary>
    <div class="hist-body">${s.entries.map(e => { const x = EX[e.ex]; return `<div><b>${esc(exName(e.ex))}</b> &nbsp;<span class="mono">${e.sets.map(t => x && x.time ? num(t.r) + 's' : fmtN(num(t.w) || 0) + 'x' + num(t.r)).join('  ')}</span>${e.form ? ` <span class="chip">${ico('camera')} form ${e.form.score}</span>` : ''}</div>`; }).join('')}${s.note ? `<div style="margin-top:6px">${esc(s.note)}</div>` : ''}
    <div><button class="link" data-act="delsession" data-id="${s.id}">Delete session</button></div></div></details>`).join('');
}
ACT.delsession = d => confirmDlg('Delete this session from your history?', 'Delete', () => { db.sessions = db.sessions.filter(s => s.id !== d.id); save(); render(); }, true);

function viewTrain() {
  if (db.active) return viewLogger();
  const ph = phaseOf(currentPhaseId()), todayDk = planFor(today()).dk;
  const days = Object.entries(ph.weekdays).map(([wd, dk]) => ({ wd: +wd, dk, ...ph.days[dk] })).sort((a, b) => ((a.wd + 6) % 7) - ((b.wd + 6) % 7));
  return `<div class="page"><div class="head"><div><div class="eyebrow">02 / Train</div><h1 class="display">Pick a <em>session.</em></h1></div></div>
    <div class="grid g2">${days.map(d => `<div class="card ${d.dk === todayDk && hasStarted() ? '' : ''}" style="${d.dk === todayDk ? 'border-color:var(--ink)' : ''}">
      <div class="row between"><span class="label">${WD[d.wd]}day${d.dk === todayDk ? ' &middot; today' : ''}</span><span class="chip">${d.ex.length} exercises</span></div>
      <h3 class="sub" style="margin:10px 0 4px;font-size:32px">${esc(d.title)}</h3><div class="note">${esc(d.focus)}</div>
      <div class="note" style="margin:12px 0 16px;line-height:1.6">${d.ex.slice(0, 4).map(r => esc(exName(r[0]))).join(', ')}${d.ex.length > 4 ? `, +${d.ex.length - 4} more` : ''}</div>
      <button class="btn ${d.dk === todayDk ? 'accent' : 'solid'}" data-act="start" data-dk="${d.dk}">${ico('play')} Start ${esc(d.title)}</button></div>`).join('')}
      <div class="card flat" style="border-style:dashed"><div class="label">Anything else</div><h3 class="sub" style="margin:10px 0 4px;font-size:32px">Free session</h3><div class="note" style="margin-bottom:16px">Build your own workout from the library.</div><button class="btn ghost" data-act="start" data-dk="">${ico('plus')} Start empty</button></div></div>
    <div class="sec"><div class="row between"><h2 class="title">History</h2><span class="note">${db.sessions.length} session${db.sessions.length === 1 ? '' : 's'}</span></div><div class="card" style="padding:6px 18px">${sessionHistory()}</div></div>
    <div class="sec card tight"><div class="row between wrap"><div><b>Auto-start rest timer</b><div class="note">Starts when you tick a set. 2:30 for big lifts, 1:15 for small ones.</div></div><div class="seg" role="group" aria-label="Auto rest timer"><button aria-pressed="${S().restAuto}" data-act="restauto" data-v="1">On</button><button aria-pressed="${!S().restAuto}" data-act="restauto" data-v="0">Off</button></div></div></div></div>`;
}
ACT.restauto = d => { S().restAuto = d.v === '1'; save(); render(); };
ACT.restadd = d => { if (timer.iv) { timer.end += +d.s * 1000; timer.total += +d.s; tickRest(); } };
ACT.restskip = () => stopRest();

/* ---------------- Plan ---------------- */
function dayTable(day) {
  const row = r => `<tr><td><button class="ex-link" data-act="info" data-ex="${esc(r[0])}">${esc(exName(r[0]))}</button>${r[4] ? `<div class="note">${esc(r[4])}</div>` : ''}</td><td class="mono">${r[1]} x ${repsLabel(r[2], r[3])}${EX[r[0]] && EX[r[0]].time ? ' s' : ''}</td><td class="mono note">${mmss(restFor(r[0]))}</td></tr>`;
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Exercise</th><th>Sets x reps</th><th>Rest</th></tr></thead><tbody>${day.ex.map(row).join('')}${day.neck ? `<tr><td colspan="3" class="label" style="padding-top:14px">Neck block (end of the session)</td></tr>${NECK_BLOCK.map(row).join('')}` : ''}</tbody></table></div>`;
}
function planProgramme() {
  const cur = currentPhaseId(), pid = ui.planPhase || cur, p = phaseOf(pid);
  let days = '';
  for (let i = 1; i <= 7; i++) {
    const wd = i % 7, dk = p.weekdays[wd], d = dk && p.days[dk];
    days += d ? `<details class="card day-card" ${i === 1 ? 'open' : ''}><summary><span class="wd">${WD[wd]}</span><span><b>${esc(d.title)}</b><span class="note" style="display:block">${esc(d.focus)} &middot; ${d.ex.length} exercises</span></span><span class="chev">${ico('down')}</span></summary><div style="padding:6px 18px 12px">${dayTable(d)}</div></details>`
      : `<div class="card day-card tight" style="opacity:.75"><div style="display:grid;grid-template-columns:54px 1fr;gap:14px;align-items:center"><span class="wd" style="font:400 30px var(--serif)">${WD[wd]}</span><span class="note">Rest, walk or stretch</span></div></div>`;
  }
  return `<div class="row wrap between" style="margin-bottom:16px"><div class="seg" role="group" aria-label="Phase">${PROGRAMS.map(x => `<button aria-pressed="${x.id === pid}" data-act="planphase" data-p="${x.id}">Phase ${x.id}${x.id === cur ? ' *' : ''}</button>`).join('')}</div>
    <div class="row gap wrap">${S().phase ? `<button class="btn sm ghost" data-act="setphase" data-p="0">Switch to automatic phase</button>` : ''}${pid !== cur || !S().phase ? `<button class="btn sm solid" data-act="setphase" data-p="${pid}">Use Phase ${pid} now</button>` : ''}</div></div>
    <div class="card" style="margin-bottom:16px"><div class="row between wrap"><h2 class="title">${esc(p.name)}</h2><span class="chip">Months ${esc(p.months)}</span></div><p style="margin-top:10px;max-width:62ch">${esc(p.blurb)}</p>
      <p class="note" style="margin-top:8px">* = your current phase (${S().phase ? 'chosen by you' : 'automatic from your start date'}).</p></div>
    <div class="stack">${days}</div>
    <div class="card" style="margin-top:16px"><div class="card-h"><span>Rules for this phase</span></div><ul class="bullets" style="font-size:15px;gap:8px">${p.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
}
ACT.planphase = d => { ui.planPhase = +d.p; render(); };
ACT.setphase = d => { S().phase = +d.p; save(); toast(+d.p ? `Phase ${d.p} is now active` : 'Phase is automatic again'); render(); };
function planLibrary() {
  const areas = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Neck'];
  const t = ui.libQ.trim().toLowerCase();
  const list = EXERCISES.filter(x => (ui.libArea === 'All' || x.area === ui.libArea) && (!t || (x.name + x.muscles + x.equip).toLowerCase().includes(t)));
  return `<div class="row wrap gap" style="margin-bottom:12px">${areas.map(a => `<button class="chip ${ui.libArea === a ? 'on' : ''}" data-act="libarea" data-a="${a}">${a}</button>`).join('')}</div>
    <div class="search" style="margin-bottom:12px"><span>${ico('plan')}</span><input class="inp" placeholder="Search ${EXERCISES.length} exercises" value="${esc(ui.libQ)}" data-inp="libq" id="libq"></div>
    <div class="card" style="padding:4px 18px" id="liblist">${libRows(list)}</div>`;
}
function libRows(list) { return list.map(x => `<div class="lib-item"><div><button class="ex-link" data-act="info" data-ex="${esc(x.id)}">${esc(x.name)}</button><div class="note">${esc(x.muscles)} &middot; ${esc(x.equip)}</div></div><button class="btn sm ghost" data-act="info" data-ex="${esc(x.id)}">How to ${ico('right')}</button></div>`).join('') || '<div class="empty">No exercises match.</div>'; }
ACT.libarea = d => { ui.libArea = d.a; render(); };
INP.libq = v => { ui.libQ = v; const t = v.trim().toLowerCase(); const list = EXERCISES.filter(x => (ui.libArea === 'All' || x.area === ui.libArea) && (!t || (x.name + x.muscles + x.equip).toLowerCase().includes(t))); $('#liblist').innerHTML = libRows(list); };
ACT.plantab = d => { ui.planTab = d.t; render(); };
function planSwaps() {
  const rows = [
    ['Biceps', 'incline-curl', 'Stretch at the bottom builds the long head', 'Swap for the dumbbell curl in Phase 1'],
    ['Biceps', 'preacher', 'Strict form, hard at the top', 'Phase 2: now and then in place of the EZ-bar curl'],
    ['Biceps', 'spider', 'Constant tension at the shortened position', 'Phase 2+: as the last curl'],
    ['Biceps', 'bayesian', 'Heavy stretch under load', 'Phase 2+: 2 x 10-15'],
    ['Triceps', 'skull', 'Heavy long-head loading', 'Phase 2: swap for the pushdown on Upper 1'],
    ['Back', 'straight-arm', 'Isolates lats without the biceps', 'End of Upper 1, 2 x 12-15'],
    ['Back', 'pullover', 'Stretches the lats and lower chest', 'Phase 2+: on Upper 2'],
    ['Back', 'pullup', 'Lat width; add weight at 10 clean reps', 'Phase 2+: first back exercise'],
    ['Back', 'chest-row', 'Heavy rowing without lower-back fatigue', 'Phase 2: swap for the barbell row'],
    ['Chest', 'low-high-fly', 'Upper-chest fibres under tension', 'Upper 2 in Phase 1 and 2'],
    ['Chest', 'dips', 'Lower and outer chest', 'Phase 2: in place of the flat press every second week'],
    ['Chest', 'machine-press', 'Safe near failure without a spotter', 'Anywhere, as the last chest exercise'],
    ['Shoulders', 'cable-lateral', 'Tension at the bottom of the lift', 'Swap for the lateral raise every 8-12 weeks'],
    ['Shoulders', 'lean-lateral', 'Longer stretch for the side delt', 'Phase 2+'],
    ['Shoulders', 'rear-delt', 'Rear delts add width from behind', 'Replace the face pull now and then']
  ];
  return `<div class="card"><p style="max-width:66ch;margin-bottom:14px">No exercise makes muscle grow "very fast". Growth comes from eating enough, adding weight or reps, and training each muscle twice a week. The exercises in viral videos are mostly variations, so use them as swaps and not as extra sets.</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Area</th><th>Exercise</th><th>Why</th><th>Where</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td><button class="ex-link" data-act="info" data-ex="${r[1]}">${esc(exName(r[1]))}</button></td><td>${r[2]}</td><td class="note">${r[3]}</td></tr>`).join('')}</tbody></table></div>
    <ul class="bullets" style="margin-top:16px;font-size:14px"><li>Keep your main lifts (squat, bench, pulldown or pull-up, overhead press) so you can track progress.</li><li>Swap one or two exercises at a time, keep the same sets, and stay with the swap for 8-12 weeks.</li><li>Skip upright rows and behind-the-neck presses. A wide-grip cable row to the chest is safer.</li><li>Cheat reps, partials on every set and "21s" are fine as an occasional finisher, not as the plan.</li></ul></div>`;
}
function viewPlan() {
  const tabs = [['prog', 'Programme'], ['lib', 'Exercise library'], ['swap', 'Swaps']];
  return `<div class="page"><div class="head"><div><div class="eyebrow">03 / Plan</div><h1 class="display">The <em>programme.</em></h1></div></div>
    <div class="tabs-inline" role="tablist">${tabs.map(([id, n]) => `<button role="tab" aria-selected="${ui.planTab === id}" data-act="plantab" data-t="${id}">${n}</button>`).join('')}</div>
    ${ui.planTab === 'prog' ? planProgramme() : ui.planTab === 'lib' ? planLibrary() : planSwaps()}</div>`;
}
