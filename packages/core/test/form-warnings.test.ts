import { describe, expect, it } from 'vitest';
import { CurlChecker, hipSag, KneesInChecker, kneeToAnkle, PushupChecker, RowChecker } from '../src/coach/form-warnings';
import type { PosePoint } from '../src/coach/squat-counter';

// Rule logic on made-up poses. These rules are experimental and their accuracy is NOT tested:
// these tests only check that each rule does what its code says.

const FPS = 30;
const rad = (d: number) => (d * Math.PI) / 180;
type P = { x: number; y: number };

function blank(): PosePoint[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
}
function put(p: PosePoint[], pts: Record<number, P>, vis = 0.95) {
  for (const [i, q] of Object.entries(pts)) p[Number(i)] = { ...q, visibility: vis };
  return p;
}
/** A point at `len` from `from`, at `deg` clockwise from straight down. */
const limb = (from: P, len: number, deg: number): P => ({ x: from.x + len * Math.sin(rad(deg)), y: from.y + len * Math.cos(rad(deg)) });

/** Repeat a rep curve (0 = rest, 1 = full work) `n` times with pauses. */
function curve(n: number, secs = 2) {
  const out: number[] = Array(FPS).fill(0);
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < FPS * secs; i++) out.push(Math.sin((Math.PI * i) / (FPS * secs)));
    out.push(...Array(FPS).fill(0));
  }
  return out;
}
function run<T extends { push(t: number, p: PosePoint[] | null): { reps: { flags: string[] }[] } }>(c: T, make: (k: number) => PosePoint[], n = 1) {
  let s = c.push(0, make(0));
  curve(n).forEach((k, i) => (s = c.push(i / FPS, make(k))));
  return s.reps.map((r) => r.flags);
}

/** Side-on push-up, left side to camera. `k` 0 = arms straight, 1 = chest down. `sag` lowers the hip. */
function pushup(k: number, sag = 0) {
  const shoulder = { x: 0.3, y: 0.5 + 0.1 * k }, ankle = { x: 0.9, y: 0.6 };
  const hip = { x: 0.55, y: (shoulder.y + ankle.y) / 2 + sag };
  const wrist = { x: 0.3, y: 0.75 };
  // Elbow on the far side of the shoulder-wrist line, bending as the chest drops.
  // Upper arm and forearm 0.126 each: about 165 degrees at the top, about 73 at the bottom.
  const upper = 0.126, d = Math.hypot(wrist.x - shoulder.x, wrist.y - shoulder.y);
  const along = Math.min(d / 2, upper), off = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  const elbow = { x: shoulder.x - off, y: shoulder.y + along };
  return put(blank(), { 11: shoulder, 13: elbow, 15: wrist, 23: hip, 27: ankle });
}

/** Side-on standing curl. `k` 0 = arm straight down, 1 = curled. */
function curl(k: number, opts: { upperArmDeg?: number; swingDeg?: number } = {}) {
  const hip = { x: 0.5, y: 0.6 };
  const shoulder = limb(hip, 0.3, 180 - (opts.swingDeg ?? 0) * k); // torso leans back as k rises
  const elbow = limb(shoulder, 0.15, -(opts.upperArmDeg ?? 0) * k);
  const wrist = limb(elbow, 0.14, -(opts.upperArmDeg ?? 0) * k - 150 * k); // forearm swings up
  return put(blank(), { 11: shoulder, 13: elbow, 15: wrist, 23: hip, 25: { x: 0.5, y: 0.8 }, 27: { x: 0.5, y: 0.95 } });
}

/** Side-on bent-over row, torso 70 degrees from vertical. `k` 0 = arm hanging, 1 = pulled. */
function row(k: number, riseDeg = 0) {
  const hip = { x: 0.6, y: 0.55 };
  const shoulder = limb(hip, 0.3, 180 - 70 + riseDeg * k);
  const elbow = limb(shoulder, 0.15, 60 * k);
  const wrist = limb(elbow, 0.14, -60 * k);
  return put(blank(), { 11: shoulder, 13: elbow, 15: wrist, 23: hip, 25: { x: 0.6, y: 0.75 }, 27: { x: 0.6, y: 0.95 } });
}

/** Front-on squat. `k` 0 standing, 1 bottom. `knees` = knee gap as a share of ankle gap at the bottom. */
function frontSquat(k: number, knees = 1.1) {
  const ankleL = { x: 0.4, y: 0.9 }, ankleR = { x: 0.6, y: 0.9 };
  const gap = 0.2 * (1 + (knees - 1) * k);
  const knee = (s: -1 | 1) => ({ x: 0.5 + (s * gap) / 2, y: 0.7 + 0.02 * k });
  const hipY = 0.5 + 0.2 * k;
  return put(blank(), {
    11: { x: 0.42, y: hipY - 0.3 }, 12: { x: 0.58, y: hipY - 0.3 },
    23: { x: 0.43, y: hipY }, 24: { x: 0.57, y: hipY },
    25: knee(-1), 26: knee(1), 27: ankleL, 28: ankleR,
  });
}

describe('push-up: hips sagging', () => {
  it('measures the hip below the shoulder-ankle line', () => {
    expect(hipSag({ x: 0, y: 0 }, { x: 0.5, y: 0.1 }, { x: 1, y: 0 }, 0.4)).toBeCloseTo(0.25, 5);
    expect(hipSag({ x: 0, y: 0 }, { x: 0.5, y: -0.1 }, { x: 1, y: 0 }, 0.4)).toBeCloseTo(-0.25, 5);
  });
  it('flags a sagging rep and not a straight one', () => {
    expect(run(new PushupChecker(1), (k) => pushup(k), 2)).toEqual([[], []]);
    expect(run(new PushupChecker(1), (k) => pushup(k, 0.15))).toEqual([['hipSag']]);
  });
});

describe('curl: elbow drift and torso swing', () => {
  it('flags neither on a strict curl', () => {
    expect(run(new CurlChecker(1), (k) => curl(k))).toEqual([[]]);
  });
  it('flags the elbow moving forward', () => {
    expect(run(new CurlChecker(1), (k) => curl(k, { upperArmDeg: 50 }))).toEqual([['elbowDrift']]);
  });
  it('flags the torso swinging back', () => {
    expect(run(new CurlChecker(1), (k) => curl(k, { swingDeg: 25 }))).toEqual([['torsoSwing']]);
  });
});

describe('row: torso rising', () => {
  it('flags the torso rising and not a steady one', () => {
    expect(run(new RowChecker(1), (k) => row(k))).toEqual([[]]);
    expect(run(new RowChecker(1), (k) => row(k, 40))).toEqual([['torsoRise']]);
  });
});

describe('squat from the front: knees caving', () => {
  it('reads the knee-to-ankle ratio only front-on', () => {
    expect(kneeToAnkle(frontSquat(1, 0.6), 1)).toBeCloseTo(0.6, 5);
    const side = frontSquat(0).map((q, i) => (i === 24 ? { ...q, x: 0.44 } : q));
    expect(kneeToAnkle(side, 1)).toBe('not-front-on');
  });
  it('flags knees caving and not knees over the toes', () => {
    expect(run(new KneesInChecker(1), (k) => frontSquat(k, 1.1)).length).toBe(1);
    expect(run(new KneesInChecker(1), (k) => frontSquat(k, 1.1))).toEqual([[]]);
    expect(run(new KneesInChecker(1), (k) => frontSquat(k, 0.5))).toEqual([['kneesIn']]);
  });
});

describe('every checker', () => {
  it('says hidden when no one is in view and finds no reps', () => {
    for (const c of [new PushupChecker(1), new CurlChecker(1), new RowChecker(1), new KneesInChecker(1)]) {
      const s = c.push(0, null);
      expect(s.status).toBe('hidden');
      expect(s.reps).toEqual([]);
    }
  });
  it('drops a half rep that never reaches the working position', () => {
    const c = new CurlChecker(1);
    let s = c.push(0, curl(0));
    curve(1).forEach((k, i) => (s = c.push(i / FPS, curl(k * 0.3))));
    expect(s.reps).toEqual([]);
  });
});

describe('the live screen', () => {
  it('words every flag as a note and marks each rule as untested', async () => {
    const { LIVE_CHECKS, makeLiveCheck, NOTES, UNTESTED } = await import('../src/coach/live-checks');
    for (const k of ['squat-front', 'pushup', 'curl', 'row'] as const) expect(LIVE_CHECKS[k].tested).toBe(UNTESTED);
    expect(UNTESTED).toMatch(/^Experimental: accuracy not tested/);
    for (const f of ['kneesIn', 'hipSag', 'elbowDrift', 'torsoSwing', 'torsoRise']) expect(NOTES[f as keyof typeof NOTES]).toBeTruthy();
    const c = makeLiveCheck('pushup', 1);
    let s = c.push(0, pushup(0, 0.15));
    curve(1).forEach((k, i) => (s = c.push(i / FPS, pushup(k, 0.15))));
    expect(s.reps).toEqual([{ notes: [NOTES.hipSag] }]);
  });
});

describe('review cases', () => {
  it('a body swing that carries the arm with it is a swing, not elbow drift', () => {
    // Arm stays along the torso while the whole body leans back 25 degrees.
    const swingWithArm = (k: number) => {
      const hip = { x: 0.5, y: 0.6 };
      const lean = 25 * k;
      const shoulder = limb(hip, 0.3, 180 - lean);
      const elbow = limb(shoulder, 0.15, -lean);
      const wrist = limb(elbow, 0.14, -lean - 150 * k);
      return put(blank(), { 11: shoulder, 13: elbow, 15: wrist, 23: hip, 25: { x: 0.5, y: 0.8 }, 27: { x: 0.5, y: 0.95 } });
    };
    expect(run(new CurlChecker(1), swingWithArm)).toEqual([['torsoSwing']]);
  });

  it('a front-view squat done side-on is reported as not checked, not as clean', () => {
    const sideOn = (k: number) => frontSquat(k).map((q, i) => (i === 24 || i === 26 || i === 28 ? { ...q, x: [0.43, 0.4, 0.4][[24, 26, 28].indexOf(i)]! } : q));
    expect(run(new KneesInChecker(1), sideOn)).toEqual([['notChecked']]);
  });

  it('feet together: the knee ratio is not read', () => {
    const narrow = frontSquat(1, 0.5).map((q, i) => (i === 27 ? { ...q, x: 0.49 } : i === 28 ? { ...q, x: 0.51 } : q));
    expect(kneeToAnkle(narrow, 1)).toBe('narrow');
  });

  it('arm movement while standing upright is not judged as a push-up', () => {
    const standing = (k: number) => {
      const p = curl(k);
      return p;
    };
    const c = new PushupChecker(1);
    let s = c.push(0, standing(0));
    curve(1).forEach((k, i) => (s = c.push(i / FPS, standing(k))));
    expect(s.reps).toEqual([]);
    expect(s.status).toBe('not-side-on');
  });
});
