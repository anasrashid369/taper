/* ==================================================================
   Views part 2: Food, Body, Progress
   ================================================================== */

/* ---------------- Food ---------------- */
const foodDate = () => ui.foodDate || today();
function foodSlotCard(k, slot) {
  const list = dayFood(k).filter(e => e.slot === slot.id), t = totalsOf(list), s = S();
  const over = t.f > s.fatMeal;
  return `<section class="card slot"><div class="slot-h"><div><h3>${esc(slot.n)}</h3><div class="note mono">${slot.t}${list.length ? ` &middot; ${Math.round(t.k)} kcal &middot; ${Math.round(t.p)} g protein &middot; ${r1(t.f)} g fat` : ''}</div></div>
    <button class="btn sm ${list.length ? 'ghost' : 'solid'}" data-act="addfood" data-slot="${slot.id}">${ico('plus')} Add</button></div>
    ${over ? `<div class="slot-warn"><b>${r1(t.f)} g fat in one meal.</b> Your limit is ${s.fatMeal} g without a gallbladder. Split it into two meals or swap something for a leaner option.</div>` : ''}
    ${list.map(e => `<div class="food-row"><div>${esc(e.n)}<span class="meta">${esc(e.label || '')}${e.f > 12 ? ' &middot; <span class="pill-warn">' + r1(e.f) + ' g fat</span>' : ''}</span></div><span class="mono">${Math.round(e.k)}</span><button class="btn icon sm ghost" data-act="delfood" data-id="${e.id}" aria-label="Remove ${esc(e.n)}">${ico('x')}</button></div>`).join('')}</section>`;
}
function weekFoodSummary() {
  const days = []; for (let i = 0; i < 7; i++) { const k = addDays(today(), -i), t = dayTotals(k); if (t.k > 0) days.push({ k, ...t }); }
  if (!days.length) return '';
  const avg = key2 => days.reduce((a, d) => a + d[key2], 0) / days.length, s = S();
  const hit = days.filter(d => d.k >= s.kcal * 0.92).length;
  return `<div class="card"><div class="card-h"><span>Last 7 days</span><span class="mono">${days.length} day${days.length > 1 ? 's' : ''} logged</span></div>
    <div class="stat-row"><div class="stat"><span class="label">Avg kcal</span><div class="v">${thousands(avg('k'))}</div></div><div class="stat"><span class="label">Avg protein</span><div class="v">${Math.round(avg('p'))}<small>g</small></div></div><div class="stat"><span class="label">Avg fat</span><div class="v">${Math.round(avg('f'))}<small>g</small></div></div><div class="stat"><span class="label">Hit calories</span><div class="v">${hit}<small>/ ${days.length}</small></div></div></div></div>`;
}
function viewFood() {
  const k = foodDate(), t = dayTotals(k), s = S(), isToday = k === today();
  const pct = (v, m) => clamp(v / m * 100, 0, 100);
  return `<div class="page"><div class="head"><div><div class="eyebrow">04 / Food</div><h1 class="display">What you <em>ate.</em></h1></div>
    <div class="date-nav"><button class="btn icon ghost" data-act="fooddate" data-n="-1" aria-label="Previous day">${ico('left')}</button><div class="d">${isToday ? 'Today' : esc(shortDay(k))}</div><button class="btn icon ghost" data-act="fooddate" data-n="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${ico('right')}</button>${!isToday ? `<button class="btn sm ghost" data-act="fooddate" data-n="0">Today</button>` : ''}</div></div>
    <div class="grid g-main flow">
      <div class="stack" style="--o:2">${SLOTS.map(sl => foodSlotCard(k, sl)).join('')}
        <div class="row wrap gap"><button class="btn ghost" data-act="copyprev">${ico('plus')} Copy previous day</button><button class="btn ghost" data-act="sampleday">${ico('food')} Add the plan's sample day</button><button class="btn ghost" data-act="customfood">${ico('pencil')} Quick entry</button></div></div>
      <div class="stack" style="position:sticky;top:20px">
        <div class="card invert" style="--o:1"><div class="card-h"><span>${isToday ? 'Today' : 'This day'}</span><span class="mono">target ${thousands(s.kcal)}</span></div>
          <div class="big-n">${thousands(t.k)}<small style="color:color-mix(in oklab,var(--on-ink) 62%,transparent)">kcal</small></div>
          <div class="meter" style="margin:14px 0 6px"><i style="width:${pct(t.k, s.kcal)}%"></i></div>
          <div class="note" style="color:color-mix(in oklab,var(--on-ink) 62%,transparent)">${t.k >= s.kcal ? 'Target reached.' : `${thousands(s.kcal - t.k)} kcal to go`}</div></div>
        <div class="card" style="--o:1"><div class="card-h"><span>Macros</span></div>
          <div class="macro"><b>Protein</b><div class="meter ${t.p >= s.protein ? 'acc' : ''}"><i style="width:${pct(t.p, s.protein)}%"></i></div><span class="v">${Math.round(t.p)} / ${s.protein} g</span></div>
          <div class="macro"><b>Fat</b><div class="meter ${t.f > s.fatMax ? 'over' : ''}"><i style="width:${pct(t.f, s.fatMax)}%"></i></div><span class="v">${Math.round(t.f)} / ${s.fatMax} g</span></div>
          <div class="macro"><b>Carbs</b><div class="meter"><i style="width:${pct(t.c, s.carbs)}%"></i></div><span class="v">${Math.round(t.c)} / ${s.carbs} g</span></div>
          <p class="note" style="margin-top:10px">Fat: at most ${s.fatMeal} g in any one meal. Extra calories should come from carbs and protein.</p></div>
        <div style="--o:3">${weekFoodSummary()}</div>
      </div></div></div>`;
}
ACT.fooddate = d => { const n = +d.n; ui.foodDate = n === 0 ? null : addDays(foodDate(), n); if (ui.foodDate === today()) ui.foodDate = null; render(); };
ACT.delfood = d => { const k = foodDate(); db.food[k] = dayFood(k).filter(e => e.id !== d.id); save(); render(); };
ACT.copyprev = () => {
  const k = foodDate(), src = dayFood(addDays(k, -1));
  if (!src.length) { toast('Nothing logged the day before'); return; }
  db.food[k] = [...dayFood(k), ...src.map(e => ({ ...e, id: uid() }))]; save(); toast('Copied'); render();
};
ACT.sampleday = () => {
  const go = () => { const k = foodDate(); db.food[k] = [...dayFood(k), ...SAMPLE_DAY.map(r => ({ id: uid(), slot: r.slot, n: r.n, label: 'from the plan', k: r.k, p: r.p, f: r.f, c: r.c }))]; save(); render(); };
  if (dayFood(foodDate()).length) confirmDlg('This day already has food. Add the sample day on top?', 'Add it', go); else go();
};
function foodPickerHtml(slot, q = '') {
  const t = q.trim().toLowerCase();
  const rec = db.recent.map(findFood).filter(Boolean);
  const list = t ? allFoods().filter(f => f.n.toLowerCase().includes(t)) : [...rec, ...allFoods().filter(f => !rec.includes(f))];
  return list.map(f => { const a = foodAmount(f, f.def); return `<button data-act="foodamt" data-f="${esc(f.id)}" data-slot="${slot}"><span>${esc(f.n)}${f.f * f.def / f.size > 12 ? '<span class="fatflag">fat</span>' : ''}<span class="meta mono" style="display:block;font-size:12px;color:var(--muted)">${f.def} ${esc(f.u)}: ${Math.round(a.k)} kcal, ${Math.round(a.p)} g P, ${r1(a.f)} g F</span></span>${ico('plus')}</button>`; }).join('') || '<div class="empty">No match. Try Quick entry.</div>';
}
ACT.addfood = d => {
  ui.pickSlot = d.slot; const sl = SLOTS.find(s => s.id === d.slot);
  openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">Add to ${esc(sl.n.toLowerCase())}</h3>${closeBtn}</div>
    <div class="search" style="margin-bottom:10px"><span>${ico('plan')}</span><input class="inp" placeholder="Search foods: roti, rice, chicken, milk" data-inp="foodq" autofocus></div>
    <div class="food-pick" id="foodlist">${foodPickerHtml(d.slot)}</div>
    <div class="row between" style="margin-top:14px"><span class="note">${allFoods().length} foods. Values are approximate.</span><button class="btn sm ghost" data-act="customfood" data-slot="${d.slot}">${ico('pencil')} Quick entry</button></div>`);
};
INP.foodq = v => { $('#foodlist').innerHTML = foodPickerHtml(ui.pickSlot, v); };
ACT.foodamt = d => {
  const f = findFood(d.f); ui.pickFood = f; ui.pickSlot = d.slot;
  const mult = [0.5, 1, 1.5, 2].map(m => `<button class="chip" data-act="foodmult" data-m="${m}">${m}x</button>`).join('');
  openDlg(`<div class="dlg-top"><div><div class="eyebrow">${esc(SLOTS.find(s => s.id === d.slot).n)}</div><h3 class="dlg-h" style="margin:8px 0 0">${esc(f.n)}</h3></div>${closeBtn}</div>
    <div class="fields" style="grid-template-columns:1fr 1fr"><label class="field"><span>Amount (${esc(f.u)})</span><input id="amt" class="inp n" inputmode="decimal" value="${f.def}" data-inp="amt" autofocus></label><div class="field"><span>Quick</span><div class="row gap">${mult}</div></div></div>
    <div class="card tight" style="margin:16px 0" id="pv"></div>
    <div class="row end gap"><button class="btn ghost" data-act="addfood" data-slot="${d.slot}">Back</button><button class="btn accent" data-act="savefood">Add to log</button></div>`, 'small');
  INP.amt($('#amt').value);
};
INP.amt = v => {
  const f = ui.pickFood, n = num(v); const a = foodAmount(f, Number.isFinite(n) ? n : 0), slotFatNow = slotFat(foodDate(), ui.pickSlot) + a.f;
  $('#pv').innerHTML = `<div class="row between wrap"><b class="mono">${Math.round(a.k)} kcal</b><span class="mono note">${r1(a.p)} g protein &middot; ${r1(a.f)} g fat &middot; ${r1(a.c)} g carbs</span></div>${slotFatNow > S().fatMeal ? `<div class="note pill-warn" style="margin-top:8px">This meal would reach ${r1(slotFatNow)} g fat (limit ${S().fatMeal} g).</div>` : ''}`;
};
ACT.foodmult = d => { const f = ui.pickFood; $('#amt').value = fmtN(f.def * +d.m, 1); INP.amt($('#amt').value); };
ACT.savefood = () => {
  const f = ui.pickFood, amt = num($('#amt').value); if (!(amt > 0)) { toast('Enter an amount'); return; }
  const a = foodAmount(f, amt), k = foodDate();
  db.food[k] = [...dayFood(k), { id: uid(), slot: ui.pickSlot, fid: f.id, n: f.n, label: `${fmtN(amt)} ${f.u}`, k: Math.round(a.k), p: r1(a.p), f: r1(a.f), c: r1(a.c) }];
  db.recent = [f.id, ...db.recent.filter(x => x !== f.id)].slice(0, 8); save(); closeDlg(); toast(`${f.n} added`); render();
};
ACT.customfood = d => {
  if (d.slot) ui.pickSlot = d.slot;
  openDlg(`<div class="dlg-top"><h3 class="dlg-h" style="margin:0">Quick entry</h3>${closeBtn}</div>
    <div class="fields" style="grid-template-columns:1fr 1fr"><label class="field" style="grid-column:1/-1"><span>Name</span><input id="cn" class="inp" placeholder="e.g. Mum's chicken karahi" autofocus></label>
    <label class="field"><span>kcal</span><input id="ck" class="inp n" inputmode="decimal"></label><label class="field"><span>Protein g</span><input id="cp" class="inp n" inputmode="decimal"></label>
    <label class="field"><span>Fat g</span><input id="cf" class="inp n" inputmode="decimal"></label><label class="field"><span>Carbs g</span><input id="cc" class="inp n" inputmode="decimal"></label>
    <label class="field" style="grid-column:1/-1"><span>Meal</span><select id="cs" class="inp">${SLOTS.map(s => `<option value="${s.id}" ${s.id === ui.pickSlot ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select></label></div>
    <label class="row gap" style="margin:14px 0"><input type="checkbox" id="csave"> <span>Save as a food I can reuse</span></label>
    <div class="row end gap"><button class="btn ghost" data-act="close">Cancel</button><button class="btn accent" data-act="savecustom">Add to log</button></div>`, 'small');
};
ACT.savecustom = () => {
  const n = $('#cn').value.trim(), k = num($('#ck').value), p = num($('#cp').value) || 0, f = num($('#cf').value) || 0, c = num($('#cc').value) || 0;
  if (!n || !(k >= 0)) { toast('Add a name and calories'); return; }
  const slot = $('#cs').value, day = foodDate();
  db.food[day] = [...dayFood(day), { id: uid(), slot, n, label: 'quick entry', k: Math.round(k), p: r1(p), f: r1(f), c: r1(c) }];
  if ($('#csave').checked) db.customFoods.unshift({ id: 'c' + uid(), n, u: 'serving', def: 1, size: 1, k, p, f, c, custom: true });
  save(); closeDlg(); render();
};

/* ---------------- Body ---------------- */
function movingAvg(ws, days = 7) {
  return ws.map(w => { const lo = addDays(w.d, -(days - 1)); const v = ws.filter(x => x.d >= lo && x.d <= w.d).map(x => x.kg); return [dt(w.d).getTime(), v.reduce((a, b) => a + b, 0) / v.length]; });
}
function weightRates(n = 3) {
  const out = []; for (let i = 0; i < n; i++) { const a = avgWeight(addDays(today(), -7 * i), 7), b = avgWeight(addDays(today(), -7 * (i + 1)), 7); out.push(a != null && b != null ? a - b : null); } return out;
}
function adviceCard() {
  const lw = latestWeight(); if (!lw) return `<div class="card adv"><b>Weigh in each morning.</b> After a week the average starts to mean something.</div>`;
  const s = S(), rates = weightRates(3), recent = db.weights.filter(w => w.d >= addDays(today(), -14)).length;
  const avg = avgWeight(today(), 7) ?? lw.kg, gained = avg - s.startWeight, m = monthsSinceStart();
  const extra = Math.floor(Math.max(0, gained) / 5) * 175, target = s.kcal;
  const msgs = [];
  if (recent < 6) msgs.push('Log your weight most mornings. You have fewer than 6 entries in the last two weeks, so the weekly average is not reliable yet.');
  if (rates.every(r => r != null && r < 0.15) && m < 6 && hasStarted()) msgs.push(`<b>Three weeks below 0.15 kg a week.</b> Add 150-200 kcal a day (to about ${thousands(target + 175)} kcal). Try one more roti and a banana, or a glass of milk at night.`);
  else if (rates[0] != null && rates[0] > 0.3 && m > 2) msgs.push(`<b>Gaining faster than 0.3 kg a week.</b> Remove about 150 kcal a day. The extra is probably fat.`);
  else if (rates[0] != null) msgs.push(`Your weekly average moved <b class="mono">${rates[0] >= 0 ? '+' : ''}${fmtN(rates[0], 2)} kg</b> this week. ${rates[0] >= 0.15 && rates[0] <= 0.3 ? 'That is right in the target zone.' : rates[0] < 0.15 ? 'Slightly slow; wait for 3 weeks of data before changing anything.' : 'A little fast; keep an eye on your waist.'}`);
  if (extra > 0) msgs.push(`You are ${fmtN(gained)} kg up. For every 5 kg gained, add about 150-200 kcal, so your target is now closer to <b class="mono">${thousands(target + extra)} kcal</b>.`);
  const ms = db.measures.slice().sort((a, b) => a.d.localeCompare(b.d));
  if (ms.length >= 2) {
    const a = ms[0], b = ms[ms.length - 1], dw = (b.waist || 0) - (a.waist || 0), dc = (b.chest || 0) - (a.chest || 0), da = (b.arm || 0) - (a.arm || 0);
    if (a.waist && b.waist && a.chest && b.chest && dw > 2 && dw > dc && dw > da) msgs.push('<b>Your waist is growing faster than your chest and arms.</b> Cut about 200 kcal a day.');
  }
  return `<div class="card"><div class="card-h"><span>What the numbers say</span></div><div class="stack" style="gap:10px">${msgs.map(m => `<div class="adv">${m}</div>`).join('') || '<div class="note">Keep logging.</div>'}</div></div>`;
}
function weightTab() {
  const ws = sortedWeights(), s = S();
  let chart = '<div class="empty"><b>No weigh-ins yet.</b>Log your first weight below. Daily, in the morning, before eating.</div>';
  if (ws.length) {
    const raw = ws.map(w => [dt(w.d).getTime(), w.kg]), avg = movingAvg(ws);
    const x0 = Math.min(raw[0][0], dt(startKey()).getTime()), x1 = Math.max(raw[raw.length - 1][0] + 45 * DAY_MS, dt(startKey()).getTime() + 120 * DAY_MS);
    const band = []; for (let t = x0; t <= x1; t += 15 * DAY_MS) { const mo = Math.max(0, (t - dt(startKey()).getTime()) / DAY_MS / 30.44), [lo, hi] = corridorAt(mo); band.push([t, lo, hi]); }
    const ticks = []; for (let t = dt(startKey()); t.getTime() <= x1 + 1; t.setMonth(t.getMonth() + 1)) ticks.push([t.getTime(), t.toLocaleDateString('en-GB', { month: 'short' })]);
    chart = lineChart({ series: [{ pts: raw, cls: 'raw', dots: true }, { pts: avg, cls: '' }], band, xTicks: ticks.length > 14 ? ticks.filter((_, i) => i % 3 === 0) : ticks, yPad: 1, ylabel: v => fmtN(v, 0) }) +
      `<div class="legend"><span><i class="r"></i>Daily</span><span><i></i>7-day average</span><span><i class="b"></i>Plan corridor</span></div>`;
  }
  const lw = latestWeight(), a7 = avgWeight(today(), 7), rate = weeklyRate(), mo = monthsSinceStart(), [clo, chi] = corridorAt(mo);
  const rows = ws.slice().reverse().slice(0, 12);
  return `<div class="grid g-main"><div class="stack">
    <div class="card"><div class="card-h"><span>Body weight</span><span class="mono">${ws.length} ${ws.length === 1 ? 'entry' : 'entries'}</span></div>${chart}</div>
    <div class="card"><div class="card-h"><span>Log a weight</span></div><div class="row gap wrap"><input type="date" id="wDate" class="inp" style="max-width:180px" value="${today()}" max="${today()}"><input id="wKg" class="inp n" style="max-width:130px" inputmode="decimal" placeholder="kg"><button class="btn solid" data-act="addweight">Save</button></div>
      ${rows.length ? `<table class="tbl" style="margin-top:14px"><tbody>${rows.map(w => `<tr><td>${esc(shortDay(w.d))}</td><td class="mono">${fmtN(w.kg)} kg</td><td style="text-align:right"><button class="link note" data-act="delweight" data-d="${w.d}">Remove</button></td></tr>`).join('')}</tbody></table>` : ''}</div></div>
    <div class="stack">
      <div class="card"><div class="stat-row" style="grid-template-columns:1fr 1fr"><div class="stat"><span class="label">7-day avg</span><div class="v">${a7 ? fmtN(a7) : lw ? fmtN(lw.kg) : '-'}<small>kg</small></div></div>
        <div class="stat"><span class="label">Per week</span><div class="v">${rate ? (rate.rate >= 0 ? '+' : '') + fmtN(rate.rate, 2) : '-'}<small>kg</small></div></div>
        <div class="stat"><span class="label">BMI</span><div class="v">${lw ? fmtN(bmi(a7 || lw.kg)) : '-'}</div></div>
        <div class="stat"><span class="label">Plan range now</span><div class="v">${fmtN(clo, 0)}-${fmtN(chi, 0)}<small>kg</small></div></div></div>
        <p class="note" style="margin-top:14px">Target gain: 0.15-0.25 kg a week in months 0-6, 0.1-0.15 in months 6-18, 0.05-0.1 after. Judge by the weekly average, not single days.</p></div>
      ${adviceCard()}</div></div>`;
}
ACT.addweight = () => {
  const d = $('#wDate').value || today(), v = num($('#wKg').value); if (!(v > 30 && v < 200)) { toast('Enter a weight in kg'); return; }
  const e = db.weights.find(w => w.d === d); if (e) e.kg = v; else db.weights.push({ d, kg: v }); save(); toast('Saved'); render();
};
ACT.delweight = d => { db.weights = db.weights.filter(w => w.d !== d.d); save(); render(); };

const MEAS = [['neck', 'Neck'], ['shoulders', 'Shoulders'], ['chest', 'Chest'], ['waist', 'Waist'], ['arm', 'Upper arm'], ['thigh', 'Thigh']];
function measureTab() {
  const ms = db.measures.slice().sort((a, b) => b.d.localeCompare(a.d)), first = ms[ms.length - 1], last = ms[0];
  const ratio = m => m && m.shoulders && m.waist ? m.shoulders / m.waist : null;
  const hint = { neck: 'Just below the Adam\'s apple', shoulders: 'Around the widest point, over the deltoids', chest: 'At nipple level, relaxed', waist: 'At the navel, relaxed', arm: 'Flexed or relaxed, but be consistent', thigh: 'Mid-thigh' };
  return `<div class="grid g-main"><div class="stack">
    <div class="card"><div class="card-h"><span>Add measurements (cm)</span></div>
      <div class="fields" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))"><label class="field"><span>Date</span><input type="date" id="mDate" class="inp" value="${today()}" max="${today()}"></label>
        ${MEAS.map(([id, n]) => `<label class="field"><span>${n}</span><input id="m-${id}" class="inp n" inputmode="decimal" placeholder="${last && last[id] ? last[id] : 'cm'}" title="${hint[id]}"></label>`).join('')}</div>
      <p class="note" style="margin:12px 0">Measure every 4 weeks, in the morning, with the same tape, relaxed. Leave a box empty to skip it.</p><button class="btn solid" data-act="addmeasure">Save measurements</button></div>
    <div class="card"><div class="card-h"><span>History</span></div>${ms.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th>${MEAS.map(m => `<th>${m[1]}</th>`).join('')}<th>S/W</th><th></th></tr></thead><tbody>${ms.map(m => `<tr><td>${esc(shortDay(m.d))}</td>${MEAS.map(([id]) => `<td class="mono">${m[id] ? fmtN(m[id]) : '-'}</td>`).join('')}<td class="mono">${ratio(m) ? fmtN(ratio(m), 2) : '-'}</td><td><button class="link note" data-act="delmeasure" data-d="${m.d}">x</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><b>Nothing yet.</b>Take your starting measurements before day one.</div>'}</div></div>
    <div class="stack"><div class="card"><div class="card-h"><span>Change since start</span></div>${ms.length > 1 ? MEAS.map(([id, n]) => { const a = first[id], b = last[id]; if (!a || !b) return ''; const dv = b - a; return `<div class="row between" style="padding:9px 0;border-top:1px solid var(--rule)"><span>${n}</span><span class="mono ${id === 'waist' ? (dv > 2 ? 'pill-warn' : '') : (dv > 0 ? 'pill-good' : '')}">${dv >= 0 ? '+' : ''}${fmtN(dv)} cm</span></div>`; }).join('') : '<div class="note">Add a second set of measurements to see changes.</div>'}
      <div class="note" style="margin-top:12px">S/W is shoulders divided by waist, your V-taper score. It rises when shoulders grow and the waist stays small.</div></div>
      <div class="card"><div class="card-h"><span>Why measure?</span></div><p class="note">The scale cannot tell fat from muscle. Waist, chest, arm and neck tell you where the weight is going. If your waist grows faster than your chest and arms, cut about 200 kcal.</p></div></div></div>`;
}
ACT.addmeasure = () => {
  const d = $('#mDate').value || today(), m = { d }; let any = false;
  MEAS.forEach(([id]) => { const v = num($(`#m-${id}`).value); if (v > 10 && v < 250) { m[id] = v; any = true; } });
  if (!any) { toast('Enter at least one measurement'); return; }
  const ex = db.measures.find(x => x.d === d); if (ex) Object.assign(ex, m); else db.measures.push(m); save(); toast('Saved'); render();
};
ACT.delmeasure = d => { db.measures = db.measures.filter(m => m.d !== d.d); save(); render(); };

/* photos */
async function shrinkImage(file, max = 960, q = 0.78) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q);
  } finally { URL.revokeObjectURL(url); }
}
function hydratePhotos() { $$('img[data-photo]').forEach(async el => { try { const v = await idb.get(el.dataset.photo); if (v) el.src = v; } catch (e) { /* ignore */ } }); }
const photoPose = () => ui.pose || 'Front';
function photoTile(p, del = true) { return `<figure class="photo" style="margin:0"><img data-photo="${p.id}" alt="${esc(p.pose)} photo from ${esc(shortDay(p.d))}"><figcaption class="cap"><span>${esc(p.pose)}</span><span>${esc(shortDay(p.d))}</span></figcaption>${del ? `<button class="del" data-act="delphoto" data-id="${p.id}" aria-label="Delete photo">${ico('x')}</button>` : ''}</figure>`; }
function photosTab() {
  const ps = db.photos.slice().sort((a, b) => b.d.localeCompare(a.d)), pose = photoPose();
  const ofPose = ps.filter(p => p.pose === pose), a = ofPose[ofPose.length - 1], b = ofPose[0];
  return `<div class="stack"><div class="card"><div class="card-h"><span>Add a progress photo</span></div>
    <div class="row wrap gap"><div class="seg" role="group" aria-label="Pose">${['Front', 'Side', 'Back'].map(p => `<button aria-pressed="${p === pose}" data-act="pose" data-p="${p}">${p}</button>`).join('')}</div>
      <input type="date" id="pDate" class="inp" style="max-width:170px" value="${today()}" max="${today()}">
      <label class="btn accent" style="cursor:pointer">${ico('camera')} Choose photo<input type="file" accept="image/*" id="pFile" data-chg="photo" hidden></label></div>
    <p class="note" style="margin-top:12px">Same light, same distance, same pose, relaxed. Day 1, then once a month. Photos are stored only in this browser and are shrunk to save space.</p></div>
    ${a && b && a !== b ? `<div class="card"><div class="card-h"><span>${pose}: first vs latest</span><span class="mono">${diffDays(b.d, a.d)} days apart</span></div><div class="compare">${photoTile(a, false)}${photoTile(b, false)}</div></div>` : ''}
    <div class="card"><div class="card-h"><span>All photos</span><span class="mono">${ps.length}</span></div>${ps.length ? `<div class="photos">${ps.map(p => photoTile(p)).join('')}</div>` : '<div class="empty"><b>No photos yet.</b>Take your day-one photos before you start.</div>'}</div></div>`;
}
ACT.pose = d => { ui.pose = d.p; render(); };
CHG.photo = async (v, el) => {
  const f = el.files && el.files[0]; if (!f) return;
  try {
    const id = uid(), data = await shrinkImage(f); await idb.put(id, data);
    db.photos.push({ id, d: $('#pDate').value || today(), pose: photoPose() }); save(); toast('Photo saved'); render();
  } catch (e) { toast('Could not save that photo in this browser'); }
};
ACT.delphoto = d => confirmDlg('Delete this photo?', 'Delete', async () => { db.photos = db.photos.filter(p => p.id !== d.id); try { await idb.del(d.id); } catch (e) { /* ignore */ } save(); render(); }, true);

function viewBody() {
  const tabs = [['weight', 'Weight'], ['measure', 'Measurements'], ['photos', 'Photos']];
  return `<div class="page"><div class="head"><div><div class="eyebrow">05 / Body</div><h1 class="display">The <em>scale</em> and the tape.</h1></div></div>
    <div class="tabs-inline" role="tablist">${tabs.map(([id, n]) => `<button role="tab" aria-selected="${ui.bodyTab === id}" data-act="bodytab" data-t="${id}">${n}</button>`).join('')}</div>
    ${ui.bodyTab === 'weight' ? weightTab() : ui.bodyTab === 'measure' ? measureTab() : photosTab()}</div>`;
}
ACT.bodytab = d => { ui.bodyTab = d.t; render(); };

/* ---------------- Progress ---------------- */
const KEY_LIFTS = ['bench', 'squat', 'rdl', 'deadlift', 'ohp', 'pullup', 'barbell-row', 'lat-pulldown', 'incline-db-press', 'db-press', 'leg-press', 'hip-thrust'];
function e1rmSeries(exId) {
  return db.sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => {
    let best = 0; s.entries.forEach(e => { if (e.ex === exId) doneSets(e).forEach(t => { best = Math.max(best, e1rm(num(t.w), num(t.r))); }); });
    return best ? [dt(s.date).getTime(), best, s.date] : null;
  }).filter(Boolean);
}
function bestAtReps(ids, minReps) {
  let b = 0; db.sessions.forEach(s => s.entries.forEach(e => { if (ids.includes(e.ex)) doneSets(e).forEach(t => { if (num(t.r) >= minReps) b = Math.max(b, num(t.w) || 0); }); })); return b;
}
function bestReps(id, plainOnly) {
  let b = 0; db.sessions.forEach(s => s.entries.forEach(e => { if (e.ex === id) doneSets(e).forEach(t => { if (!plainOnly || !(num(t.w) < 0)) b = Math.max(b, num(t.r)); }); })); return b;
}
function marker(label, now, lo, hi, unit, note) {
  const pct = clamp(now / lo * 100, 0, 100), ok = now >= lo;
  return `<div class="marker"><div class="top"><b>${label}</b><span>${now ? fmtN(now) : '0'} / ${lo}${hi ? '-' + hi : ''} ${unit}</span></div><div class="meter ${ok ? 'acc' : ''}"><i style="width:${pct}%"></i></div>${note ? `<div class="note" style="margin-top:4px">${note}</div>` : ''}</div>`;
}
function volumeWeeks(n = 8) {
  const m0 = mondayOf(today()), out = [];
  for (let i = n - 1; i >= 0; i--) { const m = addDays(m0, -7 * i), v = sessionsInWeek(m).reduce((a, s) => a + sessionVolume(s), 0); out.push({ label: dt(m).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), v: Math.round(v), cls: i === 0 ? 'acc' : '' }); }
  return out;
}
function heatmap(weeks = 26) {
  const m0 = addDays(mondayOf(today()), -7 * (weeks - 1)); let h = '<div class="heat" role="img" aria-label="Training days over the last six months">';
  const done = new Set(db.sessions.map(s => s.date));
  for (let i = 0; i < weeks * 7; i++) { const k = addDays(m0, i), fut = k > today(), c = db.sessions.filter(s => s.date === k).length; h += `<i class="${c > 1 ? 'l2' : c ? 'l2' : ''} ${fut ? 'fut' : ''} ${k === today() ? 'today' : ''}" title="${esc(shortDay(k))}${c ? ' - trained' : ''}"></i>`; }
  return h + '</div>';
}
function viewProgress() {
  const total = db.sessions.length, vol = db.sessions.reduce((a, s) => a + sessionVolume(s), 0), sets = db.sessions.reduce((a, s) => a + sessionSetCount(s), 0);
  const lifts = KEY_LIFTS.map(id => ({ id, ser: e1rmSeries(id) })).filter(l => l.ser.length);
  const loggedIds = [...new Set(db.sessions.flatMap(s => s.entries.map(e => e.ex)))].filter(id => EX[id] && !EX[id].time).sort((a, b) => exName(a).localeCompare(exName(b)));
  const sel = ui.progEx && loggedIds.includes(ui.progEx) ? ui.progEx : (lifts[0] ? lifts[0].id : loggedIds[0]);
  const selSer = sel ? e1rmSeries(sel) : [];
  const mon = mondayOf(today()), ws = weeklySets(mon), phase = currentPhaseId();
  return `<div class="page"><div class="head"><div><div class="eyebrow">06 / Progress</div><h1 class="display">Proof, <em>in numbers.</em></h1></div></div>
    <div class="card"><div class="stat-row"><div class="stat"><span class="label">Sessions</span><div class="v">${total}</div></div><div class="stat"><span class="label">Sets logged</span><div class="v">${thousands(sets)}</div></div><div class="stat"><span class="label">Total lifted</span><div class="v">${vol >= 10000 ? fmtN(vol / 1000, 1) : thousands(vol)}<small>${vol >= 10000 ? 'tonnes' : 'kg'}</small></div></div><div class="stat"><span class="label">Week streak</span><div class="v">${weekStreak()}</div></div></div></div>
    <div class="grid g2 sec" style="margin-top:16px">
      <div class="card"><div class="card-h"><span>Consistency, 26 weeks</span><span class="mono">Mon to Sun</span></div>${heatmap()}</div>
      <div class="card"><div class="card-h"><span>Weekly volume (kg lifted)</span></div>${total ? barChart(volumeWeeks(), { fmt: v => v >= 1000 ? fmtN(v / 1000, 1) + 't' : v }) : '<div class="empty">Volume per week shows here once you log sessions.</div>'}</div></div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><div class="card-h"><span>Strength, estimated max</span></div><select class="inp" style="margin-bottom:14px" data-chg="progex" aria-label="Exercise">${loggedIds.map(id => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(exName(id))}</option>`).join('')}</select>
        ${selSer.length > 1 ? lineChart({ series: [{ pts: selSer.map(p => [p[0], p[1]]), cls: 'acc', dots: true }], xTicks: selSer.filter((_, i) => i % Math.ceil(selSer.length / 5) === 0).map(p => [p[0], dt(p[2]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]), yPad: 3, ylabel: v => fmtN(v, 0) }) : selSer.length ? `<div class="empty"><b>${fmtN(selSer[0][1])} kg</b>estimated max. Log it again to see the trend.</div>` : '<div class="empty"><b>Nothing yet.</b>Log weighted sets and your strength curve appears here.</div>'}
        <p class="note" style="margin-top:8px">Estimated one-rep max from your best set each session (Epley formula, sets of up to 12 reps).</p></div>
      <div class="card"><div class="card-h"><span>Key lifts</span></div>${lifts.length ? lifts.map(l => `<div class="row between" style="padding:10px 0;border-top:1px solid var(--rule)"><div><b>${esc(exName(l.id))}</b><div class="note mono">best ${fmtN(Math.max(...l.ser.map(p => p[1])))} kg</div></div>${sparkline(l.ser.slice(-12).map(p => p[1]))}</div>`).join('') : '<div class="empty">Your main lifts appear here after your first sessions.</div>'}</div></div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><div class="card-h"><span>Ready for Phase 2?</span></div><div class="markers">
        ${marker('Bench press, 5 reps', bestAtReps(['bench'], 5), 55, 60, 'kg')}${marker('Squat, 5 reps', bestAtReps(['squat'], 5), 80, 0, 'kg')}${marker('Strict pull-ups, one set', bestReps('pullup', true), 6, 8, 'reps')}</div>
        <p class="note" style="margin-top:14px">Move to Phase 2 when you cannot add reps or weight on your main lifts for three weeks in a row while eating and sleeping well. These strength numbers are guides, not deadlines.</p></div>
      <div class="card"><div class="card-h"><span>Hard sets this week</span><span class="mono">${phase >= 2 ? 'Phase 2+ targets' : 'counts only'}</span></div>${SET_TARGETS.map(t => { const n = ws[t.g] || 0; return `<div class="macro" style="grid-template-columns:150px 1fr auto"><b style="font-family:var(--sans);font-weight:500">${t.label}</b><div class="meter ${phase >= 2 && n >= t.lo ? 'acc' : ''}"><i style="width:${phase >= 2 ? clamp(n / t.lo * 100, 0, 100) : clamp(n / 12 * 100, 0, 100)}%"></i></div><span class="v">${n}${phase >= 2 ? ` / ${t.lo}-${t.hi}` : ''}</span></div>`; }).join('')}</div></div></div>`;
}
CHG.progex = v => { ui.progEx = v; render(); };
