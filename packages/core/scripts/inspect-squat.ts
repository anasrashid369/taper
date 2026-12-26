/*
 * Diagnostics for the squat set: camera view and bottom depth per label, over ALL people, test people
 * included. It was run once before the depth note was tuned; this is disclosed in docs/camera-tests.md.
 * Usage: npx tsx scripts/inspect-squat.ts <dir>
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { percentile } from '../src/coach/pose-math';

const root = process.argv[2]!;
for (const folder of ['00_Standard', '01_Err_Shallow', '02_Err_GoodMorning']) {
  const gaps: number[] = [], depths: number[] = [], noseOff: number[] = [];
  for (const f of readdirSync(join(root, folder))) {
    const rows = readFileSync(join(root, folder, f), 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(',').slice(1).map(Number));
    const P = (r: number[], i: number) => ({ x: r[i * 4]!, y: r[i * 4 + 1]! });
    const r0 = rows[0]!;
    // Hip gap in x relative to the vertical thigh length in the first (standing) frame: large = facing the camera.
    const thigh0 = Math.abs(P(r0, 25).y - P(r0, 23).y);
    gaps.push(Math.abs(P(r0, 23).x - P(r0, 24).x) / thigh0);
    noseOff.push(Math.abs(P(r0, 0).x - (P(r0, 23).x + P(r0, 24).x) / 2) / thigh0);
    // Depth: min over frames of (knee.y - hip.y) / standing thigh length, mean of both legs.
    let min = Infinity;
    for (const r of rows) {
      const h = ((P(r, 25).y - P(r, 23).y) + (P(r, 26).y - P(r, 24).y)) / 2 / thigh0;
      min = Math.min(min, h);
    }
    depths.push(min);
  }
  const q = (xs: number[]) => [0.1, 0.5, 0.9].map((p) => percentile(xs, p).toFixed(2)).join(' / ');
  console.log(`${folder}: hip gap (x / thigh) p10/p50/p90 ${q(gaps)}; nose offset ${q(noseOff)}; bottom depth ${q(depths)}`);
}
