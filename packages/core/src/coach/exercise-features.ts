/*
 * Features for exercise recognition from body points. The same code computes them for training
 * (scripts/export-exercise-features.ts) and in the app, so the two can't drift apart.
 * Each frame gives 9 view-robust signals, scaled by torso length; a 2-second window is summarised
 * as mean, spread, minimum, maximum and range of each (45 numbers).
 */
import { angleAt, dist, fromVertical, LM, visOf, type Pt } from './pose-math';
import type { PosePoint } from './squat-counter';

export const FEATURE_SETTINGS = {
  /** Window length and sampling rate for the classifier. */
  windowSec: 2,
  /**
   * 5 per second: MV7-FIT's body points exist only at 5 per second, so every source (MyDeadlift,
   * the live camera) is sampled at that rate too. A higher rate would make one dataset look
   * different from the others in the spread features.
   */
  hz: 5,
  minVisibility: 0.5,
  /** A window needs at least this share of usable frames. */
  minUsable: 0.6,
} as const;

export const SIGNALS = ['elbow', 'knee', 'hip', 'shoulder', 'torso', 'wristOverShoulder', 'wristOverHip', 'hipHeight', 'horizontal'] as const;
export const STATS = ['mean', 'sd', 'min', 'max', 'range'] as const;
export const FEATURE_NAMES = SIGNALS.flatMap((s) => STATS.map((t) => `${s}_${t}`));

type Frame = Record<(typeof SIGNALS)[number], number>;

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** The 9 signals for one frame, or null when the shoulders and hips can't be seen. */
export function frameSignals(pose: PosePoint[] | null, aspect: number, minVis: number = FEATURE_SETTINGS.minVisibility): Frame | null {
  if (!pose || pose.length < 33) return null;
  const P = (i: number): Pt | null => (visOf(pose[i]) >= minVis ? { x: pose[i]!.x * aspect, y: pose[i]!.y } : null);
  const side = (k: 'l' | 'r') => {
    const j = LM[k];
    return { sh: P(j.shoulder), el: P(j.elbow), wr: P(j.wrist), hip: P(j.hip), knee: P(j.knee), ank: P(j.ankle) };
  };
  const L = side('l'), R = side('r');
  const sh = L.sh && R.sh ? mid(L.sh, R.sh) : (L.sh ?? R.sh);
  const hip = L.hip && R.hip ? mid(L.hip, R.hip) : (L.hip ?? R.hip);
  if (!sh || !hip) return null;
  const torso = dist(sh, hip);
  if (torso < 0.02) return null;

  // Average a measure over the sides where it can be read; NaN when neither side can.
  const both = (f: (s: ReturnType<typeof side>) => number | null) => {
    const v = [f(L), f(R)].filter((x): x is number => x !== null && Number.isFinite(x));
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;
  };
  const ankle = both((s) => s.ank?.y ?? null);
  const ankleX = both((s) => s.ank?.x ?? null);
  return {
    elbow: both((s) => (s.sh && s.el && s.wr ? angleAt(s.sh, s.el, s.wr) : null)),
    knee: both((s) => (s.hip && s.knee && s.ank ? angleAt(s.hip, s.knee, s.ank) : null)),
    hip: both((s) => (s.sh && s.hip && s.knee ? angleAt(s.sh, s.hip, s.knee) : null)),
    shoulder: both((s) => (s.el && s.sh && s.hip ? angleAt(s.el, s.sh, s.hip) : null)),
    torso: fromVertical(hip, sh),
    wristOverShoulder: both((s) => (s.wr && s.sh ? (s.sh.y - s.wr.y) / torso : null)),
    wristOverHip: both((s) => (s.wr && s.hip ? (s.hip.y - s.wr.y) / torso : null)),
    hipHeight: Number.isFinite(ankle) ? (ankle - hip.y) / torso : NaN,
    horizontal: Number.isFinite(ankleX) ? Math.abs(sh.x - ankleX) / torso : NaN,
  };
}

/**
 * Summarise a window of frames (already sampled at `hz`) into the 45 features, or null if too few
 * frames are usable. Missing values in a signal are skipped; a signal missing in every frame is 0.
 */
export function windowFeatures(frames: (Frame | null)[], s = FEATURE_SETTINGS): number[] | null {
  const ok = frames.filter((f): f is Frame => f !== null);
  if (ok.length < frames.length * s.minUsable || ok.length < 3) return null;
  const out: number[] = [];
  for (const name of SIGNALS) {
    const v = ok.map((f) => f[name]).filter(Number.isFinite);
    if (!v.length) {
      out.push(0, 0, 0, 0, 0);
      continue;
    }
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
    const min = Math.min(...v), max = Math.max(...v);
    out.push(mean, sd, min, max, max - min);
  }
  return out;
}

/**
 * Resample a timed sequence of poses at `hz`, nearest frame at or before each tick, and cut it into
 * windows of `windowSec` every `strideSec`. Returns the feature vector of each window that has one.
 */
export function clipWindows(times: number[], poses: (PosePoint[] | null)[], aspect: number, strideSec = 0.5, s = FEATURE_SETTINGS): number[][] {
  if (!times.length) return [];
  const frames: (Frame | null)[] = [];
  let j = 0;
  for (let t = times[0]!; t <= times[times.length - 1]!; t += 1 / s.hz) {
    while (j + 1 < times.length && times[j + 1]! <= t + 1e-6) j++; // tolerance: t is a running float sum
    frames.push(frameSignals(poses[j] ?? null, aspect, s.minVisibility));
  }
  const n = Math.round(s.windowSec * s.hz), step = Math.max(1, Math.round(strideSec * s.hz));
  const out: number[][] = [];
  for (let i = 0; i + n <= frames.length; i += step) {
    const f = windowFeatures(frames.slice(i, i + n), s);
    if (f) out.push(f);
  }
  return out;
}
