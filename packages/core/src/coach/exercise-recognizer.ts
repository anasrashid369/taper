/*
 * Live exercise recognition from body points: a small logistic-regression model over 2-second
 * windows (see exercise-features.ts), run every half second and averaged over the last few windows
 * so the guess doesn't flicker. Below the model's confidence threshold the answer is "not sure".
 * The weights are trained offline (scripts/train-exercise.py) and checked in as exercise-model.ts.
 * Pure: no camera, no DOM.
 */
import { FEATURE_NAMES, FEATURE_SETTINGS, frameSignals, windowFeatures } from './exercise-features';
import type { PosePoint } from './squat-counter';

export interface ExerciseModel {
  classes: string[];
  features: string[];
  mean: number[];
  scale: number[];
  coef: number[][];
  intercept: number[];
  /** Below this smoothed probability the recognizer says "not sure". */
  notSureBelow: number;
}

export interface ExerciseGuess {
  /** The most likely class, or null while there is not enough to go on. */
  label: string | null;
  /** Smoothed probability of `label`. */
  confidence: number;
  /** False when confidence is under the model's threshold: show "not sure". */
  sure: boolean;
  /** Smoothed probability of every class, in model order. */
  probs: number[];
}

/** Display names. The hinge is weak: its only training data is one dataset, side-on, 5 people. */
export const EXERCISE_LABELS: Record<string, { name: string; weak?: boolean }> = {
  squat: { name: 'Squat' },
  pushup: { name: 'Push-up' },
  curl: { name: 'Biceps curl' },
  row: { name: 'Bent-over row' },
  hinge: { name: 'Hip hinge (deadlift)', weak: true },
};

/** What was tested, shown next to the guess. Numbers from docs/camera-tests.md. */
export const EXERCISE_TESTED =
  'Tested on 8 people kept out of training (public video datasets, clips of single exercises): right on 96% of 2-second stretches; it said “not sure” on 9% of them and was right 98% of the time when sure. The hip hinge comes from one small, side-on dataset, so treat it as a weak guess. Not tested on real phone use, or on rest between sets.';

export const RECOGNIZER_SETTINGS = {
  strideSec: 0.5,
  /** Number of recent windows whose probabilities are averaged. */
  smooth: 3,
  /** A longer pause between camera frames than this, in seconds, restarts the recognizer. */
  maxGapSec: 0.5,
} as const;

/** Class probabilities for one feature vector. */
export function predict(model: ExerciseModel, x: number[]): number[] {
  const z = model.coef.map((w, k) => model.intercept[k]! + w.reduce((a, wi, i) => a + wi * ((x[i]! - model.mean[i]!) / (model.scale[i]! || 1)), 0));
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

export class ExerciseRecognizer {
  private frames: (ReturnType<typeof frameSignals>)[] = [];
  private nextSample: number | null = null;
  private lastT: number | null = null;
  private nextWindow: number | null = null;
  private recent: number[][] = [];
  private current: ExerciseGuess = { label: null, confidence: 0, sure: false, probs: [] };
  private readonly n: number;

  constructor(
    private readonly model: ExerciseModel,
    private readonly aspect: number,
    private readonly s: typeof RECOGNIZER_SETTINGS = RECOGNIZER_SETTINGS,
  ) {
    if (model.features.join() !== FEATURE_NAMES.join()) throw new Error('exercise model was trained on different features');
    this.n = Math.round(FEATURE_SETTINGS.windowSec * FEATURE_SETTINGS.hz);
  }

  /** Feed one camera frame (time in seconds). Returns the current guess. */
  push(t: number, pose: PosePoint[] | null): ExerciseGuess {
    // A gap (a background tab, a stall) would fill the window with copies of one frame, which the
    // model never saw in training: start again instead.
    if (this.lastT !== null && t - this.lastT > this.s.maxGapSec) {
      this.frames = [];
      this.recent = [];
      this.nextSample = null;
      this.current = { label: null, confidence: 0, sure: false, probs: [] };
    }
    this.lastT = t;
    if (this.nextSample === null) {
      this.nextSample = t;
      this.nextWindow = t + FEATURE_SETTINGS.windowSec;
    }
    // Sample at the feature rate, holding the latest frame, as the training script does.
    const f = t >= this.nextSample ? frameSignals(pose, this.aspect) : undefined;
    while (t >= this.nextSample) {
      this.frames.push(f ?? null);
      this.nextSample += 1 / FEATURE_SETTINGS.hz;
    }
    if (this.frames.length > this.n) this.frames.splice(0, this.frames.length - this.n);
    if (t >= this.nextWindow! && this.frames.length === this.n) {
      this.nextWindow = t + this.s.strideSec;
      const x = windowFeatures(this.frames);
      if (x) this.recent.push(predict(this.model, x));
      else this.recent = []; // the person left the frame: start again rather than keep an old guess
      if (this.recent.length > this.s.smooth) this.recent.shift();
      this.current = this.summarise();
    }
    return this.current;
  }

  get guess(): ExerciseGuess {
    return this.current;
  }

  private summarise(): ExerciseGuess {
    if (!this.recent.length) return { label: null, confidence: 0, sure: false, probs: [] };
    const k = this.model.classes.length;
    const probs = Array.from({ length: k }, (_, i) => this.recent.reduce((a, p) => a + p[i]!, 0) / this.recent.length);
    let best = 0;
    for (let i = 1; i < k; i++) if (probs[i]! > probs[best]!) best = i;
    return { label: this.model.classes[best]!, confidence: probs[best]!, sure: probs[best]! >= this.model.notSureBelow, probs };
  }
}
