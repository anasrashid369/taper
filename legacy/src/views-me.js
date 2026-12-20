/* ==================================================================
   Views part 3: Guide, Me (profile / showcase), Settings, onboarding
   ================================================================== */

/* ---------------- Guide ---------------- */
function blockHtml(b) {
  if (b.t === 'p') return `<p>${esc(b.x)}</p>`;
  if (b.t === 'ul') return `<ul>${b.x.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  if (b.t === 'table') return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${b.h.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.r.map(r => `<tr>${r.map((c, i) => `<td ${i === 0 ? 'style="font-weight:600"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return '';
}
const guideText = s => (s.title + ' ' + s.blocks.map(b => b.t === 'table' ? b.h.join(' ') + ' ' + b.r.flat().join(' ') : [].concat(b.x).join(' ')).join(' ')).toLowerCase();
function guideList(q) {
  const t = q.trim().toLowerCase(), list = GUIDE.filter(s => !t || guideText(s).includes(t));
  return list.map(s => `<details ${t ? 'open' : ''}><summary>${esc(s.title)}${ico('down')}</summary><div class="prose">${s.blocks.map(blockHtml).join('')}</div></details>`).join('') || '<div class="empty"><b>Nothing found.</b>Try a different word.</div>';
}
INP.guideq = v => { ui.guideQ = v; $('#guidelist').innerHTML = guideList(v); };
function viewGuide() {
  return `<div class="page"><div class="head"><div><div class="eyebrow">07 / Guide</div><h1 class="display">How it <em>works.</em></h1></div></div>
    <div class="search" style="max-width:520px;margin-bottom:20px"><span>${ico('plan')}</span><input class="inp" placeholder="Search the guide: cramps, protein, gallbladder, neck" value="${esc(ui.guideQ)}" data-inp="guideq"></div>
    <div class="guide" id="guidelist">${guideList(ui.guideQ)}</div></div>`;
}

/* ---------------- Me ---------------- */
function autoMilestones() {
  const out = [], s = S(), sess = db.sessions.slice().sort((a, b) => a.date.localeCompare(b.date));
  out.push({ d: s.startDate, t: 'Programme start date' });
  (db.coachLog || []).forEach(l => out.push({ d: l.d, t: l.t }));
  (db.formSets || []).filter(x => !x.demo && x.reps).slice(0, 1).forEach(x => out.push({ d: x.d, t: 'First set analysed by the Form Coach' }));
  [1, 10, 25, 50, 100, 200].forEach(n => { if (sess[n - 1]) out.push({ d: sess[n - 1].date, t: n === 1 ? 'First session logged' : `${n} sessions completed` }); });
  const ws = sortedWeights();
  [1, 3, 5, 10, 15].forEach(g => { const w = ws.find(x => x.kg >= s.startWeight + g); if (w) out.push({ d: w.d, t: `+${g} kg on the scale (${fmtN(w.kg)} kg)` }); });
  return out;
}
function coachStats() {
  const fs = (db.formSets || []).filter(x => !x.demo && x.reps), ps = (db.posture || []).filter(p => p.m);
  if (!fs.length && ps.length < 2) return '';
  const side = ps.filter(p => p.view === 'side' && p.m.fwdHead != null).sort((a, b) => a.d.localeCompare(b.d)), f = formStats(90);
  const cells = [];
  if (fs.length) cells.push(`<div class="stat"><span class="label">Sets form-checked</span><div class="v">${fs.length}</div></div>`, `<div class="stat"><span class="label">Average form score</span><div class="v">${f ? f.avg : '-'}<small>/100</small></div></div>`);
  if (side.length > 1) cells.push(`<div class="stat"><span class="label">Forward head</span><div class="v">${fmtN(side[side.length - 1].m.fwdHead, 0)}<small>deg, from ${fmtN(side[0].m.fwdHead, 0)}</small></div></div>`);
  return `<div class="sec card"><div class="card-h"><span>Form and posture</span><span class="mono">on-device pose tracking</span></div><div class="stat-row">${cells.join('')}</div></div>`;
}
function viewMe() {
  const s = S(), p = db.profile, sess = db.sessions, vol = sess.reduce((a, x) => a + sessionVolume(x), 0);
  const lw = latestWeight(), days = hasStarted() ? diffDays(today(), startKey()) + 1 : 0;
  const lifts = KEY_LIFTS.map(id => ({ id, v: bestE1rm(id) })).filter(l => l.v > 0).sort((a, b) => b.v - a.v).slice(0, 4);
  const fr = db.photos.filter(x => x.pose === 'Front').sort((a, b) => a.d.localeCompare(b.d)), first = fr[0], last = fr[fr.length - 1];
  const ms = db.measures.slice().sort((a, b) => a.d.localeCompare(b.d)), m0 = ms[0], m1 = ms[ms.length - 1];
  const events = [...autoMilestones(), ...db.milestones.map(m => ({ ...m, mine: true }))].sort((a, b) => b.d.localeCompare(a.d));
  const L = p.links, linkBtns = [['instagram', 'Instagram', v => `https://instagram.com/${v.replace('@', '')}`], ['github', 'GitHub', v => `https://github.com/${v}`], ['linkedin', 'LinkedIn', v => /^https?:/.test(v) ? v : `https://linkedin.com/in/${v}`], ['website', 'Website', v => /^https?:/.test(v) ? v : `https://${v}`], ['email', 'Email', v => `mailto:${v}`]]
    .filter(([id]) => L[id]).map(([id, n, f]) => `<a class="btn sm ghost" href="${esc(f(L[id]))}" target="_blank" rel="noopener noreferrer">${n} ${ico('ext')}</a>`).join('');
  const parts = s.name.trim().split(/\s+/);
  return `<div class="page"><div class="hero-me"><div class="row between wrap no-print" style="margin-bottom:26px"><div class="eyebrow">08 / Me</div><div class="row gap"><button class="btn sm ghost" data-act="editprofile">${ico('pencil')} Edit profile</button><button class="btn sm ghost" data-act="print">${ico('print')} Save as PDF</button></div></div>
      <h1>${esc(parts[0])}${parts.length > 1 ? ` <em>${esc(parts.slice(1).join(' '))}</em>` : ''}</h1>
      <p class="tag">${esc(p.tagline)}</p>${linkBtns ? `<div class="links" style="margin-top:22px">${linkBtns}</div>` : ''}</div>
    ${p.bio ? `<div class="sec" style="margin-top:0"><div class="label" style="margin-bottom:10px">About</div><p style="max-width:62ch;font-size:17px;line-height:1.6;white-space:pre-wrap">${esc(p.bio)}</p></div>` : ''}
    <div class="sec card" style="${p.bio ? '' : 'margin-top:0'}"><div class="card-h"><span>The numbers</span><span class="mono">${hasStarted() ? `day ${days}` : 'not started yet'}</span></div>
      <div class="stat-row"><div class="stat"><span class="label">Started at</span><div class="v">${s.startWeight}<small>kg</small></div></div>
        <div class="stat"><span class="label">Now</span><div class="v">${lw ? fmtN(lw.kg) : '-'}<small>kg</small></div></div>
        <div class="stat"><span class="label">Change</span><div class="v">${lw ? (lw.kg - s.startWeight >= 0 ? '+' : '') + fmtN(lw.kg - s.startWeight) : '-'}<small>kg</small></div></div>
        <div class="stat"><span class="label">Sessions</span><div class="v">${sess.length}</div></div>
        <div class="stat"><span class="label">Lifted</span><div class="v">${vol >= 10000 ? fmtN(vol / 1000, 1) : thousands(vol)}<small>${vol >= 10000 ? 't' : 'kg'}</small></div></div></div>
      ${m0 && m1 && m0 !== m1 ? `<hr class="rule"><div class="stat-row">${MEAS.filter(([id]) => m0[id] && m1[id]).map(([id, n]) => `<div class="stat"><span class="label">${n}</span><div class="v">${fmtN(m1[id])}<small>cm ${m1[id] - m0[id] >= 0 ? '+' : ''}${fmtN(m1[id] - m0[id])}</small></div></div>`).join('')}</div>` : ''}</div>
    ${coachStats()}
    ${lifts.length ? `<div class="sec card"><div class="card-h"><span>Best lifts (estimated max)</span></div><div class="stat-row">${lifts.map(l => `<div class="stat"><span class="label">${esc(exName(l.id))}</span><div class="v">${fmtN(l.v, 0)}<small>kg</small></div></div>`).join('')}</div></div>` : ''}
    ${first && last && first !== last ? `<div class="sec card"><div class="card-h"><span>Before and after</span><span class="mono">${diffDays(last.d, first.d)} days</span></div><div class="compare" style="max-width:520px">${photoTile(first, false)}${photoTile(last, false)}</div></div>` : ''}
    <div class="sec card"><div class="card-h"><span>Journey</span><button class="btn sm ghost no-print" data-act="addmile">${ico('plus')} Add milestone</button></div>
      <div class="timeline">${events.map(e => `<div class="tl-row"><span class="d">${esc(shortDay(e.d))} ${dt(e.d).getFullYear()}</span><span>${esc(e.t)}${e.mine ? ` <button class="link note no-print" data-act="delmile" data-id="${e.id}">remove</button>` : ''}</span></div>`).join('')}</div></div>
    <div class="sec card flat"><div class="card-h"><span>How this page is built</span></div>
      <p style="max-width:66ch">One HTML file with no framework and no server. Vanilla JavaScript with modern CSS (cascade layers, oklch colour, CSS grid, view transitions), hand-written SVG charts, localStorage for logs and IndexedDB for photos, and a Web Audio rest timer. It works offline because nothing is fetched. The fonts are embedded.</p>
      <div class="row wrap gap" style="margin-top:12px"><span class="chip">Vanilla JS</span><span class="chip">CSS layers</span><span class="chip">SVG charts</span><span class="chip">IndexedDB</span><span class="chip">Offline first</span><span class="chip">Wake Lock API</span></div></div></div>`;
}
ACT.print = () => window.print();
ACT.editprofile = () => {
  const p = db.profile, L = p.links;
  openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">Edit profile</h3>${closeBtn}</div><div class="stack">
    <label class="field"><span>Name</span><input id="pn" class="inp" value="${esc(S().name)}"></label>
    <label class="field"><span>Tagline</span><input id="pt" class="inp" value="${esc(p.tagline)}" maxlength="90"></label>
    <label class="field"><span>About</span><textarea id="pb" class="inp" placeholder="A few lines about you, your goal, what you build.">${esc(p.bio)}</textarea></label>
    <div class="fields" style="grid-template-columns:1fr 1fr">${[['instagram', 'Instagram handle'], ['github', 'GitHub username'], ['linkedin', 'LinkedIn username or URL'], ['website', 'Website'], ['email', 'Email']].map(([id, n]) => `<label class="field"><span>${n}</span><input id="pl-${id}" class="inp" value="${esc(L[id])}"></label>`).join('')}</div>
    <div class="row end gap"><button class="btn ghost" data-act="close">Cancel</button><button class="btn accent" data-act="saveprofile">Save</button></div></div>`);
};
ACT.saveprofile = () => {
  S().name = $('#pn').value.trim() || 'Athlete'; db.profile.tagline = $('#pt').value.trim(); db.profile.bio = $('#pb').value.trim();
  ['instagram', 'github', 'linkedin', 'website', 'email'].forEach(id => { db.profile.links[id] = $(`#pl-${id}`).value.trim(); });
  save(); closeDlg(); render();
};
ACT.addmile = () => openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">Add a milestone</h3>${closeBtn}</div><div class="stack"><label class="field"><span>Date</span><input type="date" id="md" class="inp" value="${today()}"></label><label class="field"><span>What happened</span><input id="mt" class="inp" placeholder="First strict pull-up" autofocus></label><div class="row end gap"><button class="btn ghost" data-act="close">Cancel</button><button class="btn accent" data-act="savemile">Add</button></div></div>`, 'small');
ACT.savemile = () => { const t = $('#mt').value.trim(); if (!t) { toast('Write what happened'); return; } db.milestones.push({ id: uid(), d: $('#md').value || today(), t }); save(); closeDlg(); render(); };
ACT.delmile = d => { db.milestones = db.milestones.filter(m => m.id !== d.id); save(); render(); };

/* ---------------- Settings ---------------- */
function fieldN(id, label, unit, step) { return `<label class="field"><span>${label}${unit ? ' (' + unit + ')' : ''}</span><input class="inp n" inputmode="decimal" value="${S()[id]}" data-chg="set" data-s="${id}" data-t="n"></label>`; }
function viewSettings() {
  const s = S(), size = JSON.stringify(db).length;
  return `<div class="page"><div class="head"><div><div class="eyebrow">Settings</div><h1 class="display">Make it <em>yours.</em></h1></div></div>
    <div class="grid g2">
      <div class="card"><div class="card-h"><span>You</span></div><div class="fields">
        <label class="field"><span>Name</span><input class="inp" value="${esc(s.name)}" data-chg="set" data-s="name"></label>
        ${fieldN('heightCm', 'Height', 'cm')}${fieldN('startWeight', 'Starting weight', 'kg')}
        <label class="field"><span>Gym start date</span><input type="date" class="inp" value="${s.startDate}" data-chg="set" data-s="startDate"></label></div></div>
      <div class="card"><div class="card-h"><span>Daily targets</span></div><div class="fields">${fieldN('kcal', 'Calories', 'kcal')}${fieldN('protein', 'Protein', 'g')}${fieldN('fatMax', 'Fat, per day', 'g')}${fieldN('fatMeal', 'Fat, per meal', 'g')}${fieldN('carbs', 'Carbs', 'g')}${fieldN('waterMl', 'Water', 'ml')}</div>
        <p class="note" style="margin-top:12px">Plan defaults: about 2,800 kcal, protein 120-150 g, fat 55-80 g a day and at most 20 g per meal, carbs 380-440 g.</p></div>
      <div class="card"><div class="card-h"><span>Training</span></div><div class="stack">
        <div class="row between wrap"><div><b>Phase</b><div class="note">${s.phase ? 'Chosen by you' : 'Automatic from your start date'}</div></div><div class="seg" role="group" aria-label="Phase">${[0, 1, 2, 3].map(p => `<button aria-pressed="${s.phase === p}" data-act="setphase" data-p="${p}">${p ? p : 'Auto'}</button>`).join('')}</div></div>
        <div class="row between wrap"><div><b>Auto-start rest timer</b><div class="note">Starts when you tick a set</div></div><div class="seg" role="group" aria-label="Auto rest"><button aria-pressed="${s.restAuto}" data-act="restauto" data-v="1">On</button><button aria-pressed="${!s.restAuto}" data-act="restauto" data-v="0">Off</button></div></div>
        <div class="row between wrap"><div><b>Keep screen awake while training</b><div class="note">Uses the Wake Lock API where supported</div></div><div class="seg" role="group" aria-label="Wake lock"><button aria-pressed="${s.wake}" data-act="wake" data-v="1">On</button><button aria-pressed="${!s.wake}" data-act="wake" data-v="0">Off</button></div></div></div></div>
      <div class="card"><div class="card-h"><span>Appearance</span></div><div class="seg" role="group" aria-label="Theme">${[['auto', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, n]) => `<button aria-pressed="${s.theme === v}" data-act="theme" data-v="${v}">${n}</button>`).join('')}</div></div>
      <div class="card span2"><div class="card-h"><span>Your data</span><span class="mono">${(size / 1024).toFixed(1)} KB &middot; ${db.photos.length} photo${db.photos.length === 1 ? '' : 's'}</span></div>
        <p style="max-width:66ch;margin-bottom:14px">Everything is stored in this browser only. Nothing is uploaded anywhere. Clearing your browser data erases it, so export a backup now and then (the app reminds you every two weeks). ${storageOK ? '' : '<b class="pill-bad">Saving is currently blocked in this browser.</b>'}</p>
        <div class="row wrap gap"><button class="btn solid" data-act="export">${ico('download')} Export backup (JSON)</button>
          <label class="btn ghost" style="cursor:pointer">${ico('upload')} Restore backup<input type="file" accept="application/json,.json" data-chg="import" hidden></label>
          <button class="btn ghost" data-act="csv">${ico('download')} Workouts as CSV</button>
          <button class="btn ghost" data-act="reset" style="margin-left:auto;color:var(--bad);border-color:var(--bad)">Erase everything</button></div>
        <p class="note" style="margin-top:12px">${db.lastBackup ? `Last backup: ${esc(shortDay(db.lastBackup))}.` : 'No backup yet.'} To use the app on your phone and laptop, export on one and restore on the other.</p></div></div></div>`;
}
CHG.set = (v, el) => {
  const id = el.dataset.s; let val = v;
  if (el.dataset.t === 'n') { val = num(v); if (!Number.isFinite(val) || val < 0) { toast('Enter a number'); render(); return; } }
  S()[id] = val; save(); if (id === 'startDate' || id === 'name') render(); else toast('Saved');
};
ACT.wake = d => { S().wake = d.v === '1'; save(); syncWake(); render(); };
ACT.theme = d => { S().theme = d.v; save(); applyTheme(); render(); };
ACT.csv = () => exportCsv();
CHG.import = (v, el) => { const f = el.files && el.files[0]; if (f) confirmDlg('Restore this backup? It replaces everything currently in the app.', 'Restore', () => importAll(f), true); };
ACT.reset = () => confirmDlg('Erase all logs, weights, photos and settings from this browser? This cannot be undone.', 'Erase everything', async () => { try { await idb.clear(); } catch (e) { /* ignore */ } db = fresh(); db.onboarded = false; flush(); applyTheme(); location.hash = '#/today'; render(); maybeOnboard(); }, true);

/* ---------------- first-run welcome ---------------- */
function maybeOnboard() {
  if (db.onboarded) return;
  openDlg(`<div class="eyebrow">Welcome</div><h3 class="dlg-h" style="margin-top:10px">Set up your plan</h3>
    <p class="note" style="margin-bottom:16px">Everything is stored on this device only. You can change all of this later in Settings.</p>
    <div class="fields" style="grid-template-columns:1fr 1fr"><label class="field" style="grid-column:1/-1"><span>Your name</span><input id="ob-n" class="inp" value="${esc(S().name)}" autofocus></label>
      <label class="field"><span>Weight today (kg)</span><input id="ob-w" class="inp n" inputmode="decimal" value="${S().startWeight}"></label>
      <label class="field"><span>Height (cm)</span><input id="ob-h" class="inp n" inputmode="decimal" value="${S().heightCm}"></label>
      <label class="field" style="grid-column:1/-1"><span>Gym start date</span><input id="ob-d" type="date" class="inp" value="${S().startDate}"></label></div>
    <div class="row end" style="margin-top:20px"><button class="btn accent" data-act="onboard">Let's go</button></div>`, 'small', () => { if (!db.onboarded) { db.onboarded = true; save(); render(); } });
}
ACT.onboard = () => {
  const n = $('#ob-n').value.trim(), w = num($('#ob-w').value), h = num($('#ob-h').value), d = $('#ob-d').value;
  if (n) S().name = n; if (w > 30 && w < 200) { S().startWeight = w; if (!db.weights.length) db.weights.push({ d: today(), kg: w }); }
  if (h > 100 && h < 250) S().heightCm = h; if (d) S().startDate = d;
  db.onboarded = true; save(); closeDlg(); render();
};
