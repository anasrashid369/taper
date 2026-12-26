/*
 * Evaluate the hinge "knees past toes" check on MyDeadlift (CC BY 4.0, Conanta & Virginia,
 * doi:10.17632/w5prmmxyt9.1). Body points come from scripts/extract_pose.py (MediaPipe pose lite,
 * the model the app uses). The threshold is chosen on the 5 training people only, then the 2
 * held-out people are scored once. Usage:
 *   npx tsx scripts/eval-hinge.ts <landmark-dir> [--fixed <threshold>]
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { HINGE_SETTINGS, HingeChecker, type HingeSettings } from '../src/coach/hinge';
import type { PosePoint } from '../src/coach/squat-counter';

const dir = process.argv[2];
if (!dir) throw new Error('usage: eval-hinge.ts <landmark-dir>');
const fixedArg = process.argv.indexOf('--fixed');
const TRAIN = new Set(['S01', 'S02', 'S03', 'S05', 'S06']);
const TEST = new Set(['S04', 'S07']);

interface Clip { name: string; label: 'GB' | 'LLK' | 'PB'; subject: string; fps: number; aspect: number; frames: (PosePoint[] | null)[] }

const clips: Clip[] = readdirSync(dir)
  .filter((f) => f.endsWith('.json.gz'))
  .map((f) => {
    const d = JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString());
    const [label, subject] = f.split('_') as [Clip['label'], string];
    const frames = (d.frames as (number[][] | null)[]).map((fr) => (fr ? fr.map(([x, y, , v]) => ({ x: x!, y: y!, visibility: v })) : null));
    return { name: f.replace('.json.gz', ''), label, subject, fps: d.fps, aspect: d.w / d.h, frames };
  });

function judge(c: Clip, s: HingeSettings) {
  const k = new HingeChecker(c.aspect, s);
  c.frames.forEach((p, i) => k.push(i / c.fps, p));
  const snap = k.finish(c.frames.length / c.fps);
  if (!snap.reps.length) return { found: false, warn: false, score: NaN };
  const score = Math.min(...snap.reps.map((r) => r.kneeDeg));
  return { found: true, warn: snap.reps.some((r) => r.warn), score };
}

function table(set: Clip[], s: HingeSettings) {
  const out: Record<string, { n: number; noRep: number; warned: number }> = {};
  for (const c of set) {
    const r = judge(c, s);
    const o = (out[c.label] ??= { n: 0, noRep: 0, warned: 0 });
    o.n++;
    if (!r.found) o.noRep++;
    else if (r.warn) o.warned++;
  }
  return out;
}

const base: HingeSettings = { ...HINGE_SETTINGS };
const train = clips.filter((c) => TRAIN.has(c.subject));
const test = clips.filter((c) => TEST.has(c.subject));
console.log(`clips: ${clips.length} (train ${train.length}, test ${test.length})`);

let best = { t: base.minKneeDeg, bal: -1 };
if (fixedArg > 0) best.t = Number(process.argv[fixedArg + 1]);
else {
  for (let t = 40; t <= 140; t += 1) {
    const s = { ...base, minKneeDeg: t };
    const tb = table(train.filter((c) => c.label !== 'PB'), s);
    const tpr = tb.LLK ? tb.LLK.warned / tb.LLK.n : 0;
    const tnr = tb.GB ? 1 - tb.GB.warned / tb.GB.n : 0;
    const bal = (tpr + tnr) / 2;
    if (bal > best.bal + 1e-9) best = { t, bal };
  }
  console.log(`chosen on training people: minKneeDeg = ${best.t} (balanced accuracy on training ${(best.bal * 100).toFixed(1)}%); setting in code: ${base.minKneeDeg}`);
}
const s = { ...base, minKneeDeg: best.t };
for (const [name, set] of [['training', train], ['held-out test (S04, S07)', test]] as const) {
  const tb = table(set, s);
  console.log(`\n${name}:`);
  for (const [label, o] of Object.entries(tb)) {
    const what = label === 'LLK' ? 'knees past toes (should warn)' : label === 'GB' ? 'correct (should not warn)' : 'rounded back (other fault)';
    console.log(`  ${label.padEnd(3)} ${what.padEnd(32)} clips ${o.n}, warned ${o.warned}, no rep found ${o.noRep}`);
  }
}
