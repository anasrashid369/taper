(() => {
  if (localStorage.getItem('taper.v1')) return;
  const t = new Date(); const K = o => { const x = new Date(t); x.setDate(x.getDate() + o); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const d = { settings: { name: 'Asadullah', startWeight: 59, startDate: K(-60) }, onboarded: true, food: {}, water: {}, weights: [], sessions: [], measures: [], lastBackup: K(0) };
  for (let i = 60; i >= 0; i--) d.weights.push({ d: K(-i), kg: +(59 + (60 - i) * 0.045 + Math.sin(i * 1.7) * 0.35).toFixed(1) });
  const S = (w, r, n = 3) => Array.from({ length: n }, () => ({ w: String(w), r: String(r), done: true }));
  for (let w = 8; w >= 0; w--) for (const o of [0, 1, 3, 4]) {
    const off = -w * 7 - o; if (off > 0) continue; const p = (8 - w) * 1.25;
    d.sessions.push({ id: 's' + off, date: K(off), startedAt: Date.now() + off * 864e5, endedAt: Date.now() + off * 864e5 + 3e6, phase: 1, dk: 'u1', title: o % 2 ? 'Lower 1' : 'Upper 1', note: '',
      entries: [{ ex: 'bench', sets: S(30 + p, 8) }, { ex: 'squat', sets: S(40 + p * 2, 8, 2) }, { ex: 'lat-pulldown', sets: S(35 + p, 10, 2) }, { ex: 'lateral', sets: S(6, 12, 1) }, { ex: 'pullup', sets: S(0, Math.min(7, 2 + Math.floor(p / 2)), 2) }] });
  }
  d.measures = [{ d: K(-56), neck: 35, shoulders: 104, chest: 86, waist: 72, arm: 27 }, { d: K(-2), neck: 36, shoulders: 108, chest: 90, waist: 72.5, arm: 29.5 }];
  d.food[K(0)] = [{ id: 'a', slot: 'breakfast', n: 'Omelette and roti', label: 'x', k: 645, p: 36, f: 22, c: 76 }, { id: 'b', slot: 'mid', n: 'Shake', label: 'x', k: 565, p: 22, f: 9, c: 90 }];
  d.water[K(0)] = 1500;
  localStorage.setItem('taper.v1', JSON.stringify(d));
})();
