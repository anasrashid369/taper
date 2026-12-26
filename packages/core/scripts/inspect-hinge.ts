/*
 * Training-people-only diagnostics for the hinge check: how well candidate per-clip measures separate
 * correct (GB) from knees-past-toes (LLK) clips, as ROC AUC. Test people (S04, S07) are excluded.
 * Usage: npx tsx scripts/inspect-hinge.ts <landmark-dir>
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { angleAt, bestSide, dist, LM, percentile, pt } from '../src/coach/pose-math';
import type { PosePoint } from '../src/coach/squat-counter';

const dir = process.argv[2]!;
const TRAIN = new Set(['S01', 'S02', 'S03', 'S05', 'S06']);
type M = Record<string, number>;
const data: { label: string; m: M }[] = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json.gz'))) {
  const [label, subj] = f.split('_');
  if (!TRAIN.has(subj!) || label === 'PB') continue;
  const d = JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString());
  const a = d.w / d.h;
  const ser: Record<string, number[]> = { kt: [], ka: [], shinDeg: [], kneeDeg: [], hipDeg: [] };
  for (const fr of d.frames as (number[][] | null)[]) {
    if (!fr) continue;
    const pose: PosePoint[] = fr.map(([x, y, , v]) => ({ x: x!, y: y!, visibility: v }));
    const side = bestSide(pose, ['shoulder', 'hip', 'knee', 'ankle', 'heel', 'toe'], 0.5);
    if (!side) continue;
    const j = LM[side], P = (i: number) => pt(pose, i, a);
    const hip = P(j.hip), knee = P(j.knee), ankle = P(j.ankle), heel = P(j.heel), toe = P(j.toe), sh = P(j.shoulder);
    const dir = Math.sign(toe.x - heel.x) || 1, shin = dist(knee, ankle);
    ser.kt!.push(((knee.x - toe.x) * dir) / shin);
    ser.ka!.push(((knee.x - ankle.x) * dir) / shin);
    ser.shinDeg!.push((Math.atan2((knee.x - ankle.x) * dir, ankle.y - knee.y) * 180) / Math.PI);
    ser.kneeDeg!.push(angleAt(hip, knee, ankle));
    ser.hipDeg!.push(angleAt(sh, hip, knee));
  }
  const m: M = {};
  for (const [k, v] of Object.entries(ser)) {
    m[`${k}_p90`] = percentile(v, 0.9);
    m[`${k}_p10`] = percentile(v, 0.1);
    m[`${k}_max`] = Math.max(...v);
    m[`${k}_min`] = Math.min(...v);
  }
  m.frames = ser.kt!.length;
  data.push({ label: label!, m });
}
const pos = data.filter((d) => d.label === 'LLK'), neg = data.filter((d) => d.label === 'GB');
console.log(`training clips: LLK ${pos.length}, GB ${neg.length}`);
const auc = (k: string) => {
  let s = 0;
  for (const p of pos) for (const n of neg) s += p.m[k]! > n.m[k]! ? 1 : p.m[k] === n.m[k] ? 0.5 : 0;
  return s / (pos.length * neg.length);
};
const keys = Object.keys(data[0]!.m);
for (const k of keys.sort((a, b) => Math.abs(auc(b) - 0.5) - Math.abs(auc(a) - 0.5))) {
  const q = (xs: number[]) => [0.25, 0.5, 0.75].map((p) => percentile(xs, p).toFixed(2)).join('/');
  console.log(`${k.padEnd(14)} AUC ${auc(k).toFixed(3)}  LLK ${q(pos.map((d) => d.m[k]!))}  GB ${q(neg.map((d) => d.m[k]!))}`);
}
