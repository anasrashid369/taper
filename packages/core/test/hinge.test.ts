import { describe, expect, it } from 'vitest';
import { HINGE_SETTINGS, HingeChecker, hingeFrame } from '../src/coach/hinge';
import type { PosePoint } from '../src/coach/squat-counter';
import { makeLiveCheck, NOTES } from '../src/coach/live-checks';

// Logic tests on made-up side-on poses: they check the rules (rep finding, the warning, the
// "can't see" cases), not accuracy. Accuracy is measured on MyDeadlift; see docs/camera-tests.md.

const FPS = 30;
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * A side-on lifter. `bend` 0 = standing tall, 1 = bottom of the rep. At the bottom the hip angle is
 * about 70 degrees and the knee angle is `kneeBottom` degrees.
 */
function hinge(bend: number, kneeBottom: number, opts: { vis?: number; hipGap?: number } = {}): PosePoint[] {
  const vis = opts.vis ?? 0.95;
  const p: PosePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  const ankle = { x: 0.5, y: 0.9 };
  const shinTilt = rad((180 - (180 - (180 - kneeBottom) * bend)) / 2); // shin and thigh share the knee bend
  const knee = { x: ankle.x + 0.2 * Math.sin(shinTilt), y: ankle.y - 0.2 * Math.cos(shinTilt) };
  const hip = { x: knee.x - 0.22 * Math.sin(shinTilt), y: knee.y - 0.22 * Math.cos(shinTilt) };
  const torso = rad(100 * bend); // torso tips forward from vertical as the hinge deepens
  const shoulder = { x: hip.x + 0.3 * Math.sin(torso), y: hip.y - 0.3 * Math.cos(torso) };
  const set = (i: number, q: { x: number; y: number }) => (p[i] = { ...q, visibility: vis });
  set(11, shoulder); set(23, hip); set(25, knee); set(27, ankle);
  p[24] = { x: hip.x + (opts.hipGap ?? 0.01), y: hip.y, visibility: 0.9 };
  return p;
}

function run(c: HingeChecker, bends: number[], kneeBottom: number) {
  bends.forEach((b, i) => c.push(i / FPS, hinge(b, kneeBottom)));
  return c.finish(bends.length / FPS);
}

const down = (secs: number) => Array.from({ length: FPS * secs }, (_, i) => Math.sin((Math.PI * i) / (FPS * secs)));
const rep = (secs = 2) => [...Array(FPS).fill(0), ...down(secs), ...Array(FPS).fill(0)];

describe('hingeFrame', () => {
  it('reads the knee and hip angles', () => {
    const f = hingeFrame(hinge(1, 60), 1);
    expect(typeof f).toBe('object');
    if (typeof f === 'object') {
      expect(f.kneeDeg).toBeCloseTo(60, 0);
      expect(f.hipDeg).toBeLessThan(HINGE_SETTINGS.bottomHipDeg);
    }
  });

  it('says hidden when the legs cannot be seen, and not-side-on for a front view', () => {
    expect(hingeFrame(hinge(0.5, 120, { vis: 0.2 }), 1)).toBe('hidden');
    expect(hingeFrame(hinge(0.5, 120, { hipGap: 0.2 }), 1)).toBe('not-side-on');
    expect(hingeFrame(null, 1)).toBe('hidden');
  });
});

describe('HingeChecker', () => {
  it('finds one rep and does not warn when the knees stay fairly straight', () => {
    const s = run(new HingeChecker(1), rep(), 150);
    expect(s.reps).toHaveLength(1);
    expect(s.reps[0]!.warn).toBe(false);
  });

  it('warns when the knees bend a lot, squatting the hinge', () => {
    const s = run(new HingeChecker(1), rep(), 50);
    expect(s.reps).toHaveLength(1);
    expect(s.reps[0]!.warn).toBe(true);
    expect(s.reps[0]!.kneeDeg).toBeLessThan(HINGE_SETTINGS.minKneeDeg);
  });

  it('counts a deadlift that starts at the bottom, with the bar on the floor', () => {
    const up = Array.from({ length: FPS * 2 }, (_, i) => Math.cos((Math.PI / 2) * (i / (FPS * 2))));
    const s = run(new HingeChecker(1), [...up, ...Array(FPS).fill(0)], 150);
    expect(s.reps).toHaveLength(1);
  });

  it('drops a twitch that is too fast to be a rep', () => {
    const s = run(new HingeChecker(1), rep(0.3), 50);
    expect(s.reps).toHaveLength(0);
  });

  it('works for a lifter facing the other way, seen from their right side', () => {
    // Mirror the pose: swap left and right body points and flip x.
    const mirror = (p: PosePoint[]) => {
      const q = p.map((pt) => ({ ...pt, x: 1 - pt.x }));
      for (const [l, r] of [[11, 12], [23, 24], [25, 26], [27, 28]] as const) [q[l], q[r]] = [q[r]!, q[l]!];
      return q;
    };
    const c = new HingeChecker(1);
    rep().forEach((b, i) => c.push(i / FPS, mirror(hinge(b, 50))));
    const s = c.finish(10);
    expect(s.reps).toHaveLength(1);
    expect(s.reps[0]!.warn).toBe(true);
  });

  it('counts several reps in a row, each judged on its own', () => {
    const s = run(new HingeChecker(1), [...rep(), ...rep()], 150);
    expect(s.reps.map((r) => r.warn)).toEqual([false, false]);
    const c = new HingeChecker(1);
    let i = 0;
    for (const b of rep()) c.push(i++ / FPS, hinge(b, 150));
    for (const b of rep()) c.push(i++ / FPS, hinge(b, 50));
    expect(c.finish(i / FPS).reps.map((r) => r.warn)).toEqual([false, true]);
  });

  it('restarts, rather than stretches, a rep held at the bottom past the time limit', () => {
    // A long setup at the floor then a pull is one rep, timed from the restart: the stale start is dropped.
    const long = [...Array(FPS).fill(0), ...Array(FPS * (HINGE_SETTINGS.maxRepSec + 2)).fill(1), ...Array(FPS).fill(0)];
    const s = run(new HingeChecker(1), long, 50);
    expect(s.reps).toHaveLength(1);
    expect(s.reps[0]!.t).toBeCloseTo((FPS * (HINGE_SETTINGS.maxRepSec + 3)) / FPS, 0);
  });

  it('only closes a rep left open at the end when finish() is called', () => {
    const half = [...Array(FPS).fill(0), ...down(2).slice(0, FPS)];
    const c = new HingeChecker(1);
    half.forEach((b, i) => c.push(i / FPS, hinge(b, 50)));
    expect(c.push(half.length / FPS, hinge(1, 50)).reps).toHaveLength(0);
    expect(c.finish(half.length / FPS).reps).toHaveLength(1);
  });

  it('turns the warning into a worded note for the live screen', () => {
    const c = makeLiveCheck('hinge', 1);
    let snap = c.push(0, hinge(0, 50));
    rep().forEach((b, i) => (snap = c.push(i / FPS, hinge(b, 50))));
    expect(snap.reps).toEqual([{ notes: [NOTES.kneesBent] }]);
  });
});
