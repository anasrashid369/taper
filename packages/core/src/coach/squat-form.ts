/*
 * Squat form: depth and forward lean, per rep.
 * - Depth reuses the rep counter's rep finding and bottom depth (hip height above the knee, in thigh
 *   lengths), and flags a rep whose bottom stays above `maxBottom`. The counter itself counts a rep
 *   from a looser 0.27, so a counted rep can still get the depth note: counting is lenient on purpose,
 *   the note is stricter. Tested only on clips of unknown camera angle; the app offers it side-on.
 * - Forward lean (side view only): the torso's angle from vertical minus the shin's, at its largest
 *   frame during the rep. A common coaching cue (not something the data shows) is to keep the torso
 *   roughly in line with the shins; a "good morning" squat tips it far past them. The threshold is set
 *   from correct squats of the tuning people (see docs/camera-tests.md). The largest single frame is
 *   used, so one bad body-point frame can trigger the note. Pure: no camera, no DOM.
 */
import { bestSide, dist, fromVertical, LM, pt, visOf } from './pose-math';
import { SquatCounter, type PosePoint, type SquatSettings } from './squat-counter';

export const SQUAT_FORM_SETTINGS = {
  minVisibility: 0.5,
  /** Torso-minus-shin angle, in degrees, above which the rep is flagged as leaning forward. */
  maxLeanDeg: 33,
  /** Side-on check: the two hips must be closer than this, in thigh lengths. */
  maxHipGap: 0.45,
  /**
   * Depth note: a rep whose bottom stays above this (hip height above the knee, in thigh lengths) is
   * flagged as not reaching parallel. Separate from the rep counter's own full-depth setting, which
   * decides what is counted and is left unchanged. Tuned on the squat body-point set (see docs/camera-tests.md).
   */
  maxBottom: 0.07,
} as const;

export type SquatFormSettings = { -readonly [K in keyof typeof SQUAT_FORM_SETTINGS]: number };

export interface SquatFormRep {
  t: number;
  full: boolean;
  /** Depth at the bottom, in thigh lengths above the knee (lower is deeper). */
  bottom: number;
  /** Largest torso-minus-shin angle during the rep, or null when the lifter was not side-on. */
  lean: number | null;
  leanWarn: boolean;
  /** The hip stayed above parallel at the bottom (by the `maxBottom` setting). */
  depthWarn: boolean;
}

/** Torso-minus-shin angle for one frame, or null when it can't be read side-on. */
export function leanFrame(pose: PosePoint[] | null, aspect: number, s: SquatFormSettings = SQUAT_FORM_SETTINGS): number | null {
  if (!pose || pose.length < 29) return null;
  const side = bestSide(pose, ['shoulder', 'hip', 'knee', 'ankle'], s.minVisibility);
  if (!side) return null;
  const j = LM[side], o = LM[side === 'l' ? 'r' : 'l'];
  const P = (i: number) => pt(pose, i, aspect);
  const hip = P(j.hip), knee = P(j.knee);
  const thigh = dist(hip, knee);
  if (!thigh) return null;
  if (visOf(pose[o.hip]) >= s.minVisibility && Math.abs(P(o.hip).x - hip.x) / thigh > s.maxHipGap) return null;
  return fromVertical(hip, P(j.shoulder)) - fromVertical(P(j.ankle), knee);
}

export class SquatFormChecker {
  private readonly counter: SquatCounter;
  private leanMax: number | null = null;
  private seen = 0;
  readonly reps: SquatFormRep[] = [];
  constructor(
    private readonly aspect: number,
    private readonly s: SquatFormSettings = SQUAT_FORM_SETTINGS,
    counterSettings: Partial<SquatSettings> = {},
  ) {
    this.counter = new SquatCounter(aspect, counterSettings);
  }

  push(t: number, pose: PosePoint[] | null) {
    const snap = this.counter.push(t, pose);
    if (snap.status === 'moving') {
      const l = leanFrame(pose, this.aspect, this.s);
      if (l !== null) this.leanMax = this.leanMax === null ? l : Math.max(this.leanMax, l);
    }
    while (this.seen < this.counter.reps.length) {
      const r = this.counter.reps[this.seen++]!;
      const lean = this.leanMax;
      this.reps.push({ t: r.t, full: r.full, bottom: r.bottom, lean, leanWarn: lean !== null && lean > this.s.maxLeanDeg, depthWarn: r.bottom > this.s.maxBottom });
      this.leanMax = null;
    }
    if (snap.status !== 'moving' && snap.status !== 'hidden') this.leanMax = null;
    return { status: snap.status, depth: snap.depth, reps: this.reps };
  }
}
