import { describe, expect, it } from 'vitest';
import { leanFrame, SQUAT_FORM_SETTINGS, SquatFormChecker } from '../src/coach/squat-form';
import type { PosePoint } from '../src/coach/squat-counter';
import { makeLiveCheck, NOTES } from '../src/coach/live-checks';

// Logic tests on made-up side-on poses: they check the rules (depth note, lean note, the side-on
// requirement), not accuracy. Accuracy is measured on the squat body-point set; see docs/camera-tests.md.

const FPS = 30;
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * One side-on squatter at depth d (0 standing .. 1 = hip level with the knee). The shin tips about
 * 22 degrees at the bottom; the torso tips `torsoBottom` degrees from vertical at the bottom.
 */
function squat(d: number, torsoBottom: number, opts: { otherHipGap?: number } = {}): PosePoint[] {
  const p: PosePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.3, visibility: 0.1 }));
  const ankle = { x: 0.5, y: 0.82 };
  const knee = { x: 0.5 + 0.08 * d, y: 0.62 + 0.02 * d };
  const hip = { x: 0.5 - 0.15 * d, y: knee.y - 0.2 * (1 - d) };
  const t = rad(torsoBottom * d);
  const shoulder = { x: hip.x + 0.3 * Math.sin(t), y: hip.y - 0.3 * Math.cos(t) };
  const set = (i: number, q: { x: number; y: number }, visibility = 0.95) => (p[i] = { ...q, visibility });
  set(11, shoulder); set(23, hip); set(25, knee); set(27, ankle);
  if (opts.otherHipGap !== undefined) set(24, { x: hip.x + opts.otherHipGap, y: hip.y }, 0.9);
  return p;
}

const shinAtBottom = (Math.atan2(0.08, 0.18) * 180) / Math.PI;

function reps(n: number, depth: number, torso: number, opts?: { otherHipGap?: number }) {
  const c = new SquatFormChecker(1);
  const ds: number[] = Array(FPS).fill(0);
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < FPS * 2; i++) ds.push(depth * Math.sin((Math.PI * i) / (FPS * 2)));
    ds.push(...Array(FPS).fill(0));
  }
  let out = c.push(0, squat(0, torso, opts));
  ds.forEach((d, i) => (out = c.push(i / FPS, squat(d, torso, opts))));
  return out.reps;
}

describe('leanFrame', () => {
  it('is torso angle minus shin angle, side-on', () => {
    expect(leanFrame(squat(1, 60), 1)).toBeCloseTo(60 - shinAtBottom, 0);
    expect(leanFrame(squat(0, 60), 1)).toBeCloseTo(0, 5);
  });

  it('refuses when the lifter faces the camera (hips far apart)', () => {
    expect(leanFrame(squat(1, 60, { otherHipGap: 0.2 }), 1)).toBeNull();
  });

  it('refuses when the body is hidden', () => {
    expect(leanFrame(null, 1)).toBeNull();
    expect(leanFrame(squat(1, 60).map((q) => ({ ...q, visibility: 0.1 })), 1)).toBeNull();
  });
});

describe('SquatFormChecker', () => {
  it('raises no note on deep reps with the torso near the shin angle', () => {
    const r = reps(2, 1, 30);
    expect(r).toHaveLength(2);
    expect(r.every((x) => !x.leanWarn && !x.depthWarn && x.full)).toBe(true);
    expect(r[0]!.lean!).toBeLessThan(SQUAT_FORM_SETTINGS.maxLeanDeg);
  });

  it('flags a forward lean well past the shins', () => {
    const r = reps(2, 1, 80);
    expect(r).toHaveLength(2);
    expect(r.every((x) => x.leanWarn && !x.depthWarn)).toBe(true);
  });

  it('flags a rep that stays above parallel', () => {
    const r = reps(1, 0.6, 30);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ full: false, depthWarn: true, leanWarn: false });
  });

  it('works for a lifter seen from their right side, facing the other way', () => {
    const c = new SquatFormChecker(1);
    const mirror = (p: PosePoint[]) => {
      const q = p.map((pt) => ({ ...pt, x: 1 - pt.x }));
      for (const [l, r] of [[11, 12], [23, 24], [25, 26], [27, 28]] as const) [q[l], q[r]] = [q[r]!, q[l]!];
      return q;
    };
    const ds = [...Array(FPS).fill(0), ...Array.from({ length: FPS * 2 }, (_, i) => Math.sin((Math.PI * i) / (FPS * 2))), ...Array(FPS).fill(0)];
    let out = c.push(0, mirror(squat(0, 80)));
    ds.forEach((d, i) => (out = c.push(i / FPS, mirror(squat(d, 80)))));
    expect(out.reps).toHaveLength(1);
    expect(out.reps[0]).toMatchObject({ leanWarn: true, depthWarn: false });
  });

  it('judges each rep on its own: a leaning rep does not carry into the next', () => {
    const c = new SquatFormChecker(1);
    const one = (torso: number, t0: number) => {
      for (let i = 0; i < FPS * 3; i++) {
        const t = i / FPS, d = t < 0.5 || t > 2.5 ? 0 : Math.sin((Math.PI * (t - 0.5)) / 2);
        c.push(t0 + t, squat(d, torso));
      }
    };
    one(80, 0);
    one(30, 3);
    expect(c.reps.map((r) => r.leanWarn)).toEqual([true, false]);
  });

  it('counts a rep just short of parallel but still gives the depth note', () => {
    // Bottom about 0.15 thigh lengths above the knee: inside the counter's 0.27, above the note's 0.07.
    const r = reps(1, 0.87, 30);
    expect(r).toHaveLength(1);
    expect(r[0]!.bottom).toBeGreaterThan(SQUAT_FORM_SETTINGS.maxBottom);
    expect(r[0]).toMatchObject({ full: true, depthWarn: true });
  });

  it('measures lean in true proportions when the image is not square', () => {
    // The same pose seen in a 2:1 image: x is squashed by half in normalised units.
    const squash = (p: PosePoint[]) => p.map((q) => ({ ...q, x: 0.5 + (q.x - 0.5) / 2 }));
    expect(leanFrame(squash(squat(1, 60)), 2)).toBeCloseTo(leanFrame(squat(1, 60), 1)!, 5);
  });

  it('turns flags into worded notes for the live screen', () => {
    const c = makeLiveCheck('squat', 1);
    const ds = [...Array(FPS).fill(0), ...Array.from({ length: FPS * 2 }, (_, i) => 0.6 * Math.sin((Math.PI * i) / (FPS * 2))), ...Array(FPS).fill(0)];
    let snap = c.push(0, squat(0, 80));
    ds.forEach((d, i) => (snap = c.push(i / FPS, squat(d, 80))));
    expect(snap.reps).toHaveLength(1);
    expect(snap.reps[0]!.notes).toEqual([NOTES.notParallel, NOTES.leanForward]);
  });

  it('gives no lean reading when not side-on, but still checks depth', () => {
    const r = reps(1, 0.6, 80, { otherHipGap: 0.3 });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ lean: null, leanWarn: false, depthWarn: true });
  });
});
