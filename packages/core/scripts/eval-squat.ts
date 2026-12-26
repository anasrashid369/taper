/*
 * Evaluate squat depth and forward lean on "Dataset for: Non-standard Squat Posture Detection Method
 * Using Human Skeleton" (zhiqiang dai, Zenodo 18859797, CC BY 4.0): MediaPipe body points per clip,
 * labelled Standard, Err_Shallow or Err_GoodMorning. The image size is not published, so each clip's
 * aspect ratio is estimated as the one that keeps thigh and shin lengths most constant.
 * - Depth: the `maxBottom` note threshold is tuned on DEPTH_TUNE people (balanced accuracy) and
 *   tested on the rest. The rep counter's own full-depth setting is left as it is.
 * - Lean: the threshold is set from Standard clips of the tuning people only (TUNE below).
 * Usage: npx tsx scripts/eval-squat.ts <dir with 00_Standard, 01_Err_Shallow, 02_Err_GoodMorning>
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { percentile } from '../src/coach/pose-math';
import { SQUAT_FORM_SETTINGS, SquatFormChecker } from '../src/coach/squat-form';
import type { PosePoint } from '../src/coach/squat-counter';

const root = process.argv[2];
if (!root) throw new Error('usage: eval-squat.ts <dir>');
const FPS = 30; // not published; only used for the counter's rep-duration limits
const TUNE = new Set(['p05', 'p06', 'p07', 'p08', 'p09', 'p10']);

type Label = 'Standard' | 'Shallow' | 'GoodMorning';
interface Clip { name: string; person: string; label: Label; frames: PosePoint[][] }

function load(folder: string, label: Label): Clip[] {
  const d = join(root, folder);
  if (!existsSync(d)) return [];
  return readdirSync(d).filter((f) => f.endsWith('.csv')).map((f) => {
    const lines = readFileSync(join(d, f), 'utf8').trim().split(/\r?\n/).slice(1);
    const frames = lines.map((l) => {
      const v = l.split(',').slice(1).map(Number);
      return Array.from({ length: 33 }, (_, i) => ({ x: v[i * 4]!, y: v[i * 4 + 1]!, visibility: v[i * 4 + 3]! }));
    });
    return { name: f.replace('.csv', ''), person: f.split('_')[0]!, label, frames };
  });
}

/** The width/height ratio that keeps the better-seen leg's thigh and shin lengths most constant. */
function estimateAspect(frames: PosePoint[][]): number {
  let best = { a: 1, cv: Infinity };
  for (let a = 0.4; a <= 3.5; a += 0.01) {
    let cv = 0;
    for (const [p, q] of [[23, 25], [25, 27], [24, 26], [26, 28]] as const) {
      const ls = frames.filter((fr) => fr[p]!.visibility! > 0.5 && fr[q]!.visibility! > 0.5).map((fr) => Math.hypot((fr[p]!.x - fr[q]!.x) * a, fr[p]!.y - fr[q]!.y));
      if (ls.length < 5) continue;
      const m = ls.reduce((s, x) => s + x, 0) / ls.length;
      cv += Math.sqrt(ls.reduce((s, x) => s + (x - m) ** 2, 0) / ls.length) / m;
    }
    if (cv < best.cv) best = { a, cv };
  }
  return best.a;
}

function judge(c: Clip, maxLeanDeg: number, maxBottom = SQUAT_FORM_SETTINGS.maxBottom) {
  const aspect = estimateAspect(c.frames);
  const k = new SquatFormChecker(aspect, { ...SQUAT_FORM_SETTINGS, maxLeanDeg, maxBottom });
  // Pad with the first frame (standing) so the counter can calibrate, then play the clip.
  const lead = Array(15).fill(c.frames[0]!);
  const tail = Array(15).fill(c.frames[c.frames.length - 1]!);
  let s = k.push(0, c.frames[0]!);
  [...lead, ...c.frames, ...tail].forEach((p, i) => (s = k.push(i / FPS, p)));
  const reps = s.reps;
  return {
    aspect,
    found: reps.length > 0,
    shallow: reps.some((r) => r.depthWarn),
    bottom: reps.length ? Math.min(...reps.map((r) => r.bottom)) : NaN,
    lean: reps.length ? Math.max(...reps.map((r) => r.lean ?? -Infinity)) : NaN,
    leanWarn: reps.some((r) => r.leanWarn),
  };
}

const clips = [...load('00_Standard', 'Standard'), ...load('01_Err_Shallow', 'Shallow'), ...load('02_Err_GoodMorning', 'GoodMorning')];
console.log(`clips: ${clips.length}; people: ${new Set(clips.map((c) => c.person)).size}`);
for (const l of ['Standard', 'Shallow', 'GoodMorning'] as const) {
  const cs = clips.filter((c) => c.label === l);
  console.log(`  ${l}: ${cs.length} clips from ${new Set(cs.map((c) => c.person)).size} people (${[...new Set(cs.map((c) => c.person))].join(', ')})`);
}
const aspects = clips.map((c) => estimateAspect(c.frames));
console.log(`estimated aspect ratios: median ${percentile(aspects, 0.5).toFixed(2)}, 10th-90th ${percentile(aspects, 0.1).toFixed(2)}-${percentile(aspects, 0.9).toFixed(2)}`);

// Lean threshold from Standard clips of the tuning people: the 95th percentile of their largest lean.
const tuneLeans = clips.filter((c) => c.label === 'Standard' && TUNE.has(c.person)).map((c) => judge(c, 999).lean).filter(Number.isFinite);
const threshold = Math.round(percentile(tuneLeans, 0.95));
console.log(`\nlean threshold from ${tuneLeans.length} Standard clips of tuning people ${[...TUNE].join(', ')}: ${threshold}°`);

// Depth threshold from the depth-tuning people (both labels), by best balanced accuracy.
const DEPTH_TUNE = new Set(['p01', 'p02', ...TUNE]);
const dTune = clips.filter((c) => DEPTH_TUNE.has(c.person) && c.label !== 'GoodMorning').map((c) => ({ c, b: judge(c, 999, 999).bottom }));
let depthBest = { t: 0, bal: -1 };
for (let t = -0.3; t <= 0.4; t += 0.01) {
  const pos = dTune.filter((x) => x.c.label === 'Shallow'), neg = dTune.filter((x) => x.c.label === 'Standard');
  const bal = (pos.filter((x) => x.b > t).length / pos.length + neg.filter((x) => !(x.b > t)).length / neg.length) / 2;
  if (bal > depthBest.bal + 1e-9) depthBest = { t: +t.toFixed(2), bal };
}
console.log(`depth threshold from tuning people ${[...DEPTH_TUNE].join(', ')}: maxBottom = ${depthBest.t} (balanced accuracy on tuning ${(depthBest.bal * 100).toFixed(1)}%); setting in code: ${SQUAT_FORM_SETTINGS.maxBottom}`);

function report(title: string, cs: Clip[]) {
  const r = cs.map((c) => judge(c, threshold));
  const n = cs.length, found = r.filter((x) => x.found).length;
  console.log(`  ${title}: clips ${n} from ${new Set(cs.map((c) => c.person)).size} people, rep found ${found}, flagged not-parallel ${r.filter((x) => x.shallow).length}, flagged lean ${r.filter((x) => x.leanWarn).length}`);
}
console.log(`\nDepth (people not used for depth tuning; maxBottom ${SQUAT_FORM_SETTINGS.maxBottom}):`);
report('Standard (should not be flagged)', clips.filter((c) => c.label === 'Standard' && !DEPTH_TUNE.has(c.person)));
report('Err_Shallow (should be flagged)', clips.filter((c) => c.label === 'Shallow' && !DEPTH_TUNE.has(c.person)));
console.log('\nLean (people not used for lean tuning):');
report('Standard, test people (should not lean)', clips.filter((c) => c.label === 'Standard' && !TUNE.has(c.person)));
report('Err_GoodMorning (should lean; 1 person)', clips.filter((c) => c.label === 'GoodMorning'));
report('Err_Shallow (other fault)', clips.filter((c) => c.label === 'Shallow'));
