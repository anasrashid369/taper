/* ==================================================================
   Coach, part 2: the weekly review. Plain rules over your own logs.
   Each rule says what it saw, in numbers, and what to do about it.
   ================================================================== */
const isDeload = (k = today()) => !!(db.deload && k >= db.deload.from && k <= db.deload.to);
const lastFullWeek = () => addDays(mondayOf(today()), -7);
function loggedFoodDays(n = 7) { // [{d, t}] for the last n days (not today) that look like real logs
  const out = []; for (let i = 1; i <= n; i++) { const d = addDays(today(), -i), t = dayTotals(d); if (t.k > 600) out.push({ d, t }); } return out;
}
function rateBand(months) { return months < 6 ? [0.15, 0.25] : months < 18 ? [0.1, 0.15] : [0.05, 0.1]; }
function liftStall(id) {
  const ser = e1rmSeries(id); if (ser.length < 6) return null;
  const v = ser.map(p => p[1]), last = Math.max(...v.slice(-3)), prior = Math.max(...v.slice(-6, -3));
  return { id, last, prior, stalled: last <= prior + 0.01 };
}
function formStats(days = 45) {
  const lo = addDays(today(), -days), sets = (db.formSets || []).filter(s => s.d >= lo && !s.demo && s.reps > 0);
  if (!sets.length) return null;
  const cnt = {}; sets.forEach(s => (s.top || []).forEach(f => { cnt[f.id] = cnt[f.id] || { n: 0, msg: f.msg, ex: s.ex }; cnt[f.id].n++; }));
  const top = Object.values(cnt).sort((a, b) => b.n - a.n)[0];
  const half = sets.length >> 1, a = sets.slice(0, half), b = sets.slice(half), mean = xs => xs.length ? xs.reduce((s, x) => s + x.score, 0) / xs.length : 0;
  return { n: sets.length, avg: Math.round(mean(sets)), top, delta: sets.length >= 4 ? Math.round(mean(b) - mean(a)) : null };
}
function buildReview() {
  const items = [], t = today(), months = monthsSinceStart(), started = hasStarted();
  const add = (id, sev, title, body, action) => { if (db.snooze && db.snooze[id] && db.snooze[id] >= t) return; items.push({ id, sev, title, body, action }); };
  const S0 = S();
  /* 1. intake gap */
  const fd = loggedFoodDays(7); let underEating = false;
  if (fd.length >= 4) {
    const avgK = fd.reduce((a, x) => a + x.t.k, 0) / fd.length, avgP = fd.reduce((a, x) => a + x.t.p, 0) / fd.length;
    if (avgK < S0.kcal * 0.88) { underEating = true; add('eat', 'act', `You are eating ${thousands(S0.kcal - avgK)} kcal under target`, `On ${fd.length} logged days you averaged ${thousands(avgK)} of ${thousands(S0.kcal)} kcal. A flat scale usually means this, not a slow metabolism. Add a liquid meal (a banana-milk-oats shake is about 565 kcal) or one more snack before changing the target.`, { label: 'Open food log', go: '#/food' }); }
    else if (avgP < S0.protein * 0.85) add('protein', 'watch', `Protein averages ${Math.round(avgP)} g`, `Your target is ${S0.protein} g. You are at ${Math.round(avgP / S0.protein * 100)}% of it on logged days. Eggs, chicken, daal, yoghurt and milk close the gap cheaply.`, { label: 'Open food log', go: '#/food' });
  }
  /* 2. scale trend */
  const wk = programWeek(), recentW = db.weights.filter(w => w.d >= addDays(t, -21)).length;
  if (started && wk >= 3 && recentW >= 8) {
    const a = avgWeight(t, 7), c = avgWeight(addDays(t, -14), 7);
    if (a != null && c != null) {
      const rate = (a - c) / 2, [lo, hi] = rateBand(months);
      if (rate < lo - 0.07 && !underEating) add('kcal-up', 'act', `Weight is ${rate <= 0.02 ? 'flat' : 'rising slowly'}: ${rate >= 0 ? '+' : ''}${fmtN(rate, 2)} kg a week`, `Over the last two weeks your 7-day average went from ${fmtN(c, 1)} to ${fmtN(a, 1)} kg. The plan expects ${lo}-${hi} kg a week at this stage, and your food log says you are hitting your target, so raise calories by 150 (35 g of carbs).`, { label: 'Raise target by 150 kcal', act: 'kcalup' });
      else if (rate > hi + 0.15) add('kcal-down', 'watch', `Gaining fast: +${fmtN(rate, 2)} kg a week`, `The plan allows up to ${hi} kg a week. Faster than that is mostly fat. Trim 150 kcal (35 g carbs) and see the next two weeks.`, { label: 'Lower target by 150 kcal', act: 'kcaldown' });
      else if (rate >= lo - 0.03 && rate <= hi + 0.1) add('scale-ok', 'good', `Scale is on plan: +${fmtN(rate, 2)} kg a week`, `Seven-day average ${fmtN(a, 1)} kg, up from ${fmtN(c, 1)} two weeks ago. Change nothing.`);
    }
  }
  /* 3. stalled lifts and deload */
  const stalls = KEY_LIFTS.map(liftStall).filter(x => x && x.stalled), recentDeload = db.deload && db.deload.to >= addDays(t, -21);
  if (isDeload()) add('deload-on', 'watch', 'Deload week is on', `Until ${shortDay(db.deload.to)}: fewer sets and about 10% lighter. Move well, do not chase numbers.`, { label: 'End deload', act: 'enddeload' });
  else if (started && !recentDeload) {
    let streak = 0, m = lastFullWeek(); while (streak < 12 && sessionsInWeek(m).length >= 2 && m >= startKey()) { streak++; m = addDays(m, -7); }
    if (stalls.length >= 2) add('deload', 'act', `${stalls.length} main lifts have stalled`, `${stalls.slice(0, 3).map(x => exName(x.id)).join(', ')}: no new best in the last three sessions. A planned light week lets recovery catch up. Then you usually jump past the old numbers.`, { label: 'Start a deload week', act: 'startdeload' });
    else if (streak >= 6) add('deload', 'watch', `${streak} hard weeks in a row`, 'After six straight weeks, one light week keeps joints happy and strength climbing. It will cut sets by about 40% and weights by 10%.', { label: 'Start a deload week', act: 'startdeload' });
    else if (stalls.length === 1) add('stall-' + stalls[0].id, 'watch', `${exName(stalls[0].id)} has stalled`, `Best estimated max was ${fmtN(stalls[0].prior, 1)} kg and the last three sessions reached ${fmtN(stalls[0].last, 1)} kg. Keep the same weight and chase one extra rep per set. Check sleep and food first.`);
  }
  /* 4. consistency and volume of the last full week */
  if (started && wk >= 2) {
    const m = lastFullWeek(), n = sessionsInWeek(m).length, plan = plannedInWeek(m);
    if (n <= plan - 2) add('missed', 'act', `You trained ${n} of ${plan} sessions last week`, 'Pick fixed days and put them in your calendar. Missing one session is fine, two in a row is a pattern. Even a short session beats none.', { label: 'Choose a session', go: '#/train' });
    else if (n < plan) add('missed1', 'watch', `You trained ${n} of ${plan} sessions last week`, 'One missed session is normal. If you can, make it up on the free day instead of skipping it.');
    if (currentPhaseId() >= 2 && n >= plan - 1) { const ws = weeklySets(m), lag = SET_TARGETS.filter(x => (ws[x.g] || 0) < x.lo * 0.7); if (lag.length) add('volume', 'watch', `Low volume: ${lag.slice(0, 3).map(x => x.label.toLowerCase()).join(', ')}`, lag.slice(0, 3).map(x => `${x.label}: ${ws[x.g] || 0} sets against ${x.lo}-${x.hi}`).join('. ') + '. Add two sets to those exercises next week.'); }
  }
  /* 5. sleep */
  const sl = []; for (let i = 0; i < 7; i++) { const v = num((db.habits[addDays(t, -i)] || {}).sleep); if (v > 0) sl.push(v); }
  if (sl.length >= 4) { const a = sl.reduce((x, y) => x + y, 0) / sl.length; if (a < 7) add('sleep', 'watch', `Sleep averages ${fmtN(a, 1)} hours`, 'Muscle is built asleep. Getting to seven hours is the cheapest gain available: same bedtime, phone away 30 minutes before.'); }
  /* 6. form and posture */
  const fs = formStats();
  if (fs && fs.top && fs.top.n >= 2) add('form', 'watch', `Most common form flag: ${fs.top.msg.split('.')[0].toLowerCase()}`, `It came up ${fs.top.n} times across ${fs.n} checked sets (average score ${fs.avg}). Open the Form Coach and film your next set of that lift.`, { label: 'Film a set', go: '#/coach' });
  else if (fs && fs.delta != null && fs.delta >= 5) add('form-up', 'good', `Form scores are up ${fs.delta} points`, `Average ${fs.avg} over ${fs.n} checked sets. The lifts are getting cleaner.`);
  const ps = (db.posture || []).filter(p => p.view === 'side' && p.m && p.m.fwdHead != null).sort((x, y) => x.d.localeCompare(y.d));
  if (ps.length >= 2) { const d = ps[0].m.fwdHead - ps[ps.length - 1].m.fwdHead; if (d >= 3) add('posture-up', 'good', `Forward head improved by ${fmtN(d, 0)} degrees`, `From ${fmtN(ps[0].m.fwdHead, 0)} to ${fmtN(ps[ps.length - 1].m.fwdHead, 0)} degrees since ${shortDay(ps[0].d)}. Keep up the chin tucks.`); }
  /* 7. nothing to say? say that */
  const order = { act: 0, watch: 1, good: 2 };
  items.sort((a, b) => order[a.sev] - order[b.sev]);
  if (!items.length) items.push({ id: 'quiet', sev: 'good', title: started ? 'Nothing needs changing' : 'Nothing to review yet', body: started ? 'Keep logging weight, food and sessions. The review reads them every week and speaks up when something drifts.' : 'Once the programme starts and you log a few weeks of weight, food and training, this page tells you when to add calories, take a deload week or fix a lift.' });
  return items;
}
const reviewCount = () => buildReview().filter(x => x.sev !== 'good' && x.id !== 'quiet').length;
function logCoach(text) { db.coachLog = db.coachLog || []; db.coachLog.push({ d: today(), t: text }); }
ACT.kcalup = () => { const s = S(); s.kcal += 150; s.carbs += 35; logCoach(`Raised the calorie target to ${thousands(s.kcal)} kcal after a flat scale.`); db.snooze = db.snooze || {}; db.snooze['kcal-up'] = addDays(today(), 14); save(); toast(`Target is now ${thousands(s.kcal)} kcal`); render(); };
ACT.kcaldown = () => { const s = S(); s.kcal -= 150; s.carbs -= 35; logCoach(`Lowered the calorie target to ${thousands(s.kcal)} kcal after fast gain.`); db.snooze = db.snooze || {}; db.snooze['kcal-down'] = addDays(today(), 14); save(); toast(`Target is now ${thousands(s.kcal)} kcal`); render(); };
ACT.startdeload = () => { db.deload = { from: today(), to: addDays(today(), 6) }; logCoach(`Deload week started on ${shortDay(today())}.`); save(); toast('Deload week started: fewer sets, lighter weights'); render(); };
ACT.enddeload = () => { db.deload = null; save(); render(); };
ACT.snooze = d => { db.snooze = db.snooze || {}; db.snooze[d.id] = addDays(today(), 7); save(); render(); };
