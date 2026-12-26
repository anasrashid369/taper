import { describe, expect, it } from 'vitest';
import { FEATURE_NAMES, frameSignals, windowFeatures } from '../src/coach/exercise-features';
import { ExerciseRecognizer, predict, type ExerciseModel } from '../src/coach/exercise-recognizer';
import type { PosePoint } from '../src/coach/squat-counter';

// Mechanics only, with a hand-made two-class model: windowing, smoothing, "not sure", resets.
// Accuracy of the trained model is measured on held-out people; see docs/camera-tests.md.

const FPS = 30;

/** A standing person facing the camera; `elbow` 0 = arms straight down, 1 = forearms curled up. */
function person(elbow: number, knee = 0): PosePoint[] {
  const p: PosePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  const set = (i: number, x: number, y: number) => (p[i] = { x, y, visibility: 0.95 });
  for (const [s, dx] of [[0, -1], [1, 1]] as const) {
    const sx = 0.5 + dx * 0.1;
    set(11 + s, sx, 0.3);
    set(13 + s, sx, 0.45);
    const a = elbow * 2.6; // forearm swings up from straight down
    set(15 + s, sx + dx * 0.02, 0.45 + 0.15 * Math.cos(a));
    set(23 + s, 0.5 + dx * 0.07, 0.6 - 0.1 * knee);
    set(25 + s, 0.5 + dx * 0.07 + 0.05 * knee, 0.75 - 0.03 * knee);
    set(27 + s, 0.5 + dx * 0.07, 0.9);
  }
  return p;
}

const idx = (name: string) => FEATURE_NAMES.indexOf(name);
/** Says "curl" when the elbow angle swings, "squat" when the knee angle swings. */
const MODEL: ExerciseModel = {
  classes: ['curl', 'squat'],
  features: [...FEATURE_NAMES],
  mean: FEATURE_NAMES.map(() => 0),
  scale: FEATURE_NAMES.map(() => 1),
  coef: [
    FEATURE_NAMES.map((_, i) => (i === idx('elbow_range') ? 0.1 : i === idx('knee_range') ? -0.1 : 0)),
    FEATURE_NAMES.map((_, i) => (i === idx('elbow_range') ? -0.1 : i === idx('knee_range') ? 0.1 : 0)),
  ],
  intercept: [0, 0],
  notSureBelow: 0.8,
};

function feed(r: ExerciseRecognizer, secs: number, at: (t: number) => PosePoint[] | null, t0 = 0) {
  let g = r.guess;
  for (let i = 0; i < secs * FPS; i++) g = r.push(t0 + i / FPS, at(t0 + i / FPS));
  return g;
}
const curl = (t: number) => person((1 - Math.cos(Math.PI * t)) / 2);
const squat = (t: number) => person(0, (1 - Math.cos(Math.PI * t)) / 2);

describe('predict', () => {
  it('gives probabilities that sum to 1', () => {
    const x = windowFeatures(Array.from({ length: 20 }, (_, i) => frameSignals(curl(i / 10), 1)))!;
    const p = predict(MODEL, x);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(p[0]!).toBeGreaterThan(p[1]!);
  });
});

describe('ExerciseRecognizer', () => {
  it('has no guess until a full window has been seen', () => {
    const r = new ExerciseRecognizer(MODEL, 1);
    expect(feed(r, 1.5, curl).label).toBeNull();
    expect(feed(r, 1, curl, 1.5).label).toBe('curl');
  });

  it('recognises each movement and is sure when the model is confident', () => {
    expect(feed(new ExerciseRecognizer(MODEL, 1), 5, curl)).toMatchObject({ label: 'curl', sure: true });
    expect(feed(new ExerciseRecognizer(MODEL, 1), 5, squat)).toMatchObject({ label: 'squat', sure: true });
  });

  it('says not sure when the model cannot tell', () => {
    const g = feed(new ExerciseRecognizer(MODEL, 1), 5, () => person(0));
    expect(g.label).not.toBeNull();
    expect(g.sure).toBe(false);
    expect(g.confidence).toBeLessThan(MODEL.notSureBelow);
  });

  it('follows a change of exercise after a few windows', () => {
    const r = new ExerciseRecognizer(MODEL, 1);
    feed(r, 5, curl);
    expect(feed(r, 4, squat, 5).label).toBe('squat');
  });

  it('drops its guess when the person leaves the frame', () => {
    const r = new ExerciseRecognizer(MODEL, 1);
    feed(r, 5, curl);
    expect(feed(r, 3, () => null, 5).label).toBeNull();
  });

  it('starts again after a pause in the camera frames, such as a background tab', () => {
    const r = new ExerciseRecognizer(MODEL, 1);
    feed(r, 5, curl);
    expect(r.guess.label).toBe('curl');
    expect(r.push(20, curl(20)).label).toBeNull();
  });

  it('refuses a model trained on different features', () => {
    expect(() => new ExerciseRecognizer({ ...MODEL, features: ['x'] }, 1)).toThrow();
  });
});
