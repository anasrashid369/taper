import { describe, expect, it } from 'vitest';
import { SquatCounter, type PosePoint } from '../src/coach/squat-counter';

// Logic tests on made-up poses. They check the rules (what counts, what is dropped), not accuracy:
// accuracy can only be measured on real video.

const FPS = 30;
type Leg = { hip: PosePoint; knee: PosePoint; ankle: PosePoint };

/** One leg seen from the side at depth d (0 standing .. 1 = hip level with the knee). */
function leg(d: number, x = 0.5): Leg {
  const knee = { x: x + 0.08 * d, y: 0.62 + 0.02 * d, visibility: 0.95 };
  return { hip: { x: x - 0.15 * d, y: knee.y - 0.2 * (1 - d), visibility: 0.95 }, knee, ankle: { x, y: 0.82, visibility: 0.95 } };
}

function pose(left: Leg, right: Leg | null = null): PosePoint[] {
  const p: PosePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.3, visibility: 0.9 }));
  p[23] = left.hip; p[25] = left.knee; p[27] = left.ankle;
  const r = right ?? { hip: { ...left.hip, visibility: 0.1 }, knee: { ...left.knee, visibility: 0.1 }, ankle: { ...left.ankle, visibility: 0.1 } };
  p[24] = r.hip; p[26] = r.knee; p[28] = r.ankle;
  return p;
}

/** Depth over time for `reps` reps of `secs` each, with standing pauses, at FPS. */
function depths(reps: number, maxDepth: number, secs = 2, pause = 1): number[] {
  const out: number[] = Array(FPS * pause).fill(0);
  for (let r = 0; r < reps; r++) {
    for (let i = 0; i < FPS * secs; i++) out.push(maxDepth * Math.sin((Math.PI * i) / (FPS * secs)));
    out.push(...Array(FPS * pause).fill(0));
  }
  return out;
}

function run(ds: number[], make: (d: number, i: number) => PosePoint[] | null = (d) => pose(leg(d))) {
  const c = new SquatCounter(1);
  ds.forEach((d, i) => c.push(i / FPS, make(d, i)));
  return c;
}

describe('SquatCounter', () => {
  it('counts full reps side-on', () => {
    const c = run(depths(3, 1));
    expect(c.snapshot).toMatchObject({ reps: 3, shallow: 0, status: 'ready' });
    expect(c.reps.every((r) => r.full)).toBe(true);
  });

  it('does not count reps that stop above knee height', () => {
    const c = run(depths(3, 0.5));
    expect(c.snapshot).toMatchObject({ reps: 0, shallow: 3 });
  });

  it('counts with both legs in view, as from the front', () => {
    const c = run(depths(2, 1), (d) => pose(leg(d, 0.42), leg(d, 0.58)));
    expect(c.snapshot.reps).toBe(2);
    expect(c.snapshot.sides).toEqual(['l', 'r']);
  });

  it('waits for a standing measurement before counting', () => {
    const c = new SquatCounter(1);
    expect(c.push(0, pose(leg(0.6))).status).toBe('starting');
    expect(c.push(0.1, pose(leg(0))).status).toBe('ready');
  });

  it('says it cannot see you and drops the rep when an ankle leaves the view mid-rep', () => {
    const ds = depths(2, 1);
    const firstRep = { from: FPS * 1.5, to: FPS * 2.5 }; // around the bottom of rep 1
    const c = run(ds, (d, i) => {
      const p = pose(leg(d));
      if (i >= firstRep.from && i < firstRep.to) p[27] = { ...p[27]!, visibility: 0.2 };
      return p;
    });
    expect(c.snapshot.reps).toBe(1); // only the second rep
    const seen = new SquatCounter(1);
    let hidden = false;
    ds.forEach((d, i) => {
      const p = pose(leg(d));
      if (i >= firstRep.from && i < firstRep.to) p[27] = { ...p[27]!, y: 1.05 }; // out of the frame
      hidden ||= seen.push(i / FPS, p).status === 'hidden';
    });
    expect(hidden).toBe(true);
  });

  it('rides out a short dropout without losing the rep', () => {
    const c = run(depths(1, 1), (d, i) => (i >= FPS * 1.8 && i < FPS * 2 ? null : pose(leg(d)))); // 0.2 s of no person
    expect(c.snapshot.reps).toBe(1);
  });

  it('reports hidden when no person is found for longer than the grace period', () => {
    const c = new SquatCounter(1);
    c.push(0, pose(leg(0)));
    expect(c.push(0.2, null).status).toBe('ready');
    expect(c.push(0.6, null).status).toBe('hidden');
  });

  it('does not turn jitter while standing into reps', () => {
    let seed = 7;
    const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.03;
    const c = run(Array(FPS * 10).fill(0), (d) => {
      const l = leg(d);
      return pose({ hip: { ...l.hip, y: l.hip.y + noise() }, knee: { ...l.knee, y: l.knee.y + noise() }, ankle: l.ankle });
    });
    expect(c.snapshot).toMatchObject({ reps: 0, shallow: 0 });
  });

  it('ignores a bounce too quick to be a rep', () => {
    const quick = [...Array(FPS).fill(0), ...Array.from({ length: 12 }, (_, i) => Math.sin((Math.PI * i) / 12)), ...Array(FPS).fill(0)]; // 0.4 s
    expect(run(quick).snapshot.reps).toBe(0);
  });
});
