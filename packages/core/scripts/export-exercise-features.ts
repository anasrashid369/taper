/*
 * Turn extracted body points into one CSV row per 2-second window for training the exercise
 * classifier. Sources (both CC BY 4.0):
 *  - MV7-FIT (Prashanth et al., doi:10.17632/kgbb3yn47p.3): files like subject_001_squat_good_front.json.gz
 *  - MyDeadlift (Conanta & Virginia, doi:10.17632/w5prmmxyt9.1): files like GB_S01_R01.json.gz (hinge)
 * Usage: npx tsx scripts/export-exercise-features.ts <out.csv> <mv7-landmark-dir> [<mydeadlift-landmark-dir>]
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { clipWindows, FEATURE_NAMES } from '../src/coach/exercise-features';
import type { PosePoint } from '../src/coach/squat-counter';

const [out, mv7, dead] = process.argv.slice(2);
if (!out || !mv7) throw new Error('usage: export-exercise-features.ts <out.csv> <mv7-dir> [<mydeadlift-dir>]');
const LABEL: Record<string, string> = { squat: 'squat', push_up: 'pushup', bicep_curl: 'curl', bicep: 'curl', back: 'row' }; // one MV7 file is named bicep_good_side

const rows: string[] = [['dataset', 'person', 'label', 'quality', 'view', 'clip', ...FEATURE_NAMES].join(',')];
function add(dir: string, file: string, meta: (string | number)[]) {
  const d = JSON.parse(gunzipSync(readFileSync(join(dir, file))).toString());
  const poses = (d.frames as (number[][] | null)[]).map((fr) => (fr ? fr.map(([x, y, , v]) => ({ x: x!, y: y!, visibility: v })) : null)) as (PosePoint[] | null)[];
  const times = poses.map((_, i) => i / d.fps);
  for (const f of clipWindows(times, poses, d.w / d.h)) rows.push([...meta, ...f.map((x) => +x.toFixed(4))].join(','));
}
let clips = 0;
for (const f of readdirSync(mv7).filter((x) => x.endsWith('.json.gz'))) {
  const m = f.match(/^subject_(\d+)_(squat|push_up|bicep_curl|bicep|back)_(good|bad)_(front|side|diagonal)\.json\.gz$/);
  if (!m) continue;
  add(mv7, f, ['mv7', `mv7-${m[1]}`, LABEL[m[2]!]!, m[3]!, m[4]!, f.replace('.json.gz', '')]);
  clips++;
}
if (dead) {
  for (const f of readdirSync(dead).filter((x) => x.endsWith('.json.gz'))) {
    const [q, s] = f.split('_');
    add(dead, f, ['mydeadlift', `dl-${s}`, 'hinge', q === 'GB' ? 'good' : 'bad', 'side', f.replace('.json.gz', '')]);
    clips++;
  }
}
writeFileSync(out, rows.join('\n') + '\n');
console.log(`${clips} clips, ${rows.length - 1} windows -> ${out}`);
