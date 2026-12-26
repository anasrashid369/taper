import { describe, expect, it } from 'vitest';
import { forwardHeadAngle, POSTURE_SETTINGS } from '../src/coach/posture';
import type { PosePoint } from '../src/coach/squat-counter';

// Geometry tests on made-up poses. They check the maths and the "can't measure" cases, not accuracy:
// no openly licensed side photos with measured head posture were found to test accuracy against.

const L = { ear: 7, shoulder: 11, hip: 23 };
const R = { ear: 8, shoulder: 12, hip: 24 };

/** A side-on person facing `dir` (+1 = towards image right) with the ear `deg` degrees forward of the shoulder. */
function sideOn(deg: number, dir: 1 | -1 = 1, opts: { near?: 'l' | 'r'; vis?: number; shoulderGap?: number; aspect?: number } = {}): PosePoint[] {
  const aspect = opts.aspect ?? 1;
  const near = opts.near ?? 'l';
  const vis = opts.vis ?? 0.95;
  const p: PosePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.2 }));
  const sh = { x: 0.5, y: 0.4 };
  const len = 0.1; // ear-to-shoulder distance, in height units
  const rad = (deg * Math.PI) / 180;
  const ear = { x: sh.x + (dir * len * Math.sin(rad)) / aspect, y: sh.y - len * Math.cos(rad) };
  const hip = { x: 0.5, y: 0.7 };
  const n = near === 'l' ? L : R;
  const f = near === 'l' ? R : L;
  p[n.ear] = { ...ear, visibility: vis };
  p[n.shoulder] = { ...sh, visibility: vis };
  p[n.hip] = { ...hip, visibility: vis };
  const gap = opts.shoulderGap ?? 0.01;
  p[f.ear] = { x: ear.x + gap, y: ear.y, visibility: 0.3 };
  p[f.shoulder] = { x: sh.x + gap, y: sh.y, visibility: 0.3 };
  p[f.hip] = { x: hip.x + gap, y: hip.y, visibility: 0.3 };
  p[0] = { x: ear.x + (dir * 0.04) / aspect, y: ear.y + 0.01, visibility: 0.9 }; // the nose is in front of the ear
  return p;
}

describe('forwardHeadAngle', () => {
  it('reads 0 when the ear is straight above the shoulder', () => {
    const r = forwardHeadAngle(sideOn(0), 1);
    expect(r.ok && r.angle).toBeCloseTo(0, 5);
  });

  it('reads the forward angle whichever way the person faces, and from either side', () => {
    for (const dir of [1, -1] as const) {
      for (const near of ['l', 'r'] as const) {
        const r = forwardHeadAngle(sideOn(30, dir, { near }), 1);
        expect(r.ok).toBe(true);
        if (r.ok) {
          expect(r.angle).toBeCloseTo(30, 5);
          expect(r.side).toBe(near === 'l' ? 'left' : 'right');
        }
      }
    }
  });

  it('is negative when the ear sits behind the shoulder', () => {
    const r = forwardHeadAngle(sideOn(-10), 1);
    expect(r.ok && r.angle).toBeCloseTo(-10, 5);
  });

  it('corrects for a non-square photo', () => {
    const r = forwardHeadAngle(sideOn(20, 1, { aspect: 0.75 }), 0.75);
    expect(r.ok && r.angle).toBeCloseTo(20, 5);
  });

  it('refuses a front-facing photo', () => {
    const r = forwardHeadAngle(sideOn(10, 1, { shoulderGap: 0.2 }), 1);
    expect(r).toEqual({ ok: false, reason: 'not-side-on' });
  });

  it('refuses when the ear, shoulder or hip cannot be seen', () => {
    const r = forwardHeadAngle(sideOn(10, 1, { vis: POSTURE_SETTINGS.minVisibility - 0.1 }), 1);
    expect(r).toEqual({ ok: false, reason: 'not-visible' });
  });

  it('refuses when the nose is hidden, because then the facing direction is unknown', () => {
    const p = sideOn(10);
    p[0] = { ...p[0]!, visibility: 0.1 };
    expect(forwardHeadAngle(p, 1)).toEqual({ ok: false, reason: 'not-visible' });
  });

  it('refuses when the face is turned to the camera, so the nose is level with the ear', () => {
    const p = sideOn(10);
    p[0] = { ...p[0]!, x: p[7]!.x + 0.005 };
    expect(forwardHeadAngle(p, 1)).toEqual({ ok: false, reason: 'not-side-on' });
  });

  it('refuses when there is no person', () => {
    expect(forwardHeadAngle(null, 1)).toEqual({ ok: false, reason: 'no-person' });
    expect(forwardHeadAngle([], 1)).toEqual({ ok: false, reason: 'no-person' });
  });

  it('refuses an upside-down or lying body instead of reading a nonsense angle', () => {
    // Seen on real clips (MV7-FIT, start of a set): hips above shoulders and ears below, which read as ~170 degrees.
    const flipped = sideOn(15).map((q) => ({ ...q, y: 1 - q.y }));
    expect(forwardHeadAngle(flipped, 1)).toEqual({ ok: false, reason: 'not-upright' });
    // Lying on the side: shoulder and hip level.
    const lying = sideOn(15).map((q) => ({ ...q, x: q.y, y: q.x }));
    expect(forwardHeadAngle(lying, 1)).toEqual({ ok: false, reason: 'not-upright' });
  });
});
