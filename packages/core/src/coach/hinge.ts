/*
 * Hip hinge (deadlift, Romanian deadlift): "knees past toes", side view only.
 * In this fault the lifter turns the hinge into a squat: the knees bend a lot and travel forward
 * past the toes. On the MyDeadlift training people the knee angle separated the fault from correct
 * reps better than the knee's position against the toe point (AUC 0.88 against 0.72; MediaPipe's toe
 * point is noisy), so the check uses the knee angle: the 10th percentile over the rep (how far the
 * knee bends, ignoring single-frame glitches) below `minKneeDeg` warns. Tuned on the 5 training
 * people only; see docs/camera-tests.md.
 * A rep runs from standing down and back up, or, as a deadlift starts with the bar on the floor,
 * from the bottom up. Pure: no camera, no DOM.
 */
import type { PosePoint } from './squat-counter';
import { angleAt, bestSide, dist, LM, percentile, pt, visOf } from './pose-math';

export const HINGE_SETTINGS = {
  minVisibility: 0.5,
  /** Hip angle (shoulder-hip-knee) at or above this: standing tall. */
  topHipDeg: 150,
  /** Hip angle below this: hinged over, mid-rep. */
  bottomHipDeg: 125,
  /** Knee angle (hip-knee-ankle), 10th percentile over the rep, below this warns. */
  minKneeDeg: 77,
  /** Front-on check: the two hips must be closer than this, in thigh lengths. */
  maxHipGap: 0.45,
  minRepSec: 0.6,
  maxRepSec: 15,
} as const;

export type HingeSettings = { -readonly [K in keyof typeof HINGE_SETTINGS]: number };

export interface HingeRep {
  t: number;
  /** 10th percentile of the knee angle over the rep, in degrees (lower = more knee bend). */
  kneeDeg: number;
  warn: boolean;
}

export type HingeStatus = 'starting' | 'ready' | 'moving' | 'hidden' | 'not-side-on';

export interface HingeSnapshot {
  status: HingeStatus;
  reps: HingeRep[];
}

const JOINTS = ['shoulder', 'hip', 'knee', 'ankle'] as const;

/** Knee and hip angles for one frame, or why they can't be read. */
export function hingeFrame(pose: PosePoint[] | null, aspect: number, s: HingeSettings = HINGE_SETTINGS): { kneeDeg: number; hipDeg: number } | 'hidden' | 'not-side-on' {
  if (!pose || pose.length < 33) return 'hidden';
  const side = bestSide(pose, JOINTS, s.minVisibility);
  if (!side) return 'hidden';
  const j = LM[side], o = LM[side === 'l' ? 'r' : 'l'];
  const P = (i: number) => pt(pose, i, aspect);
  const sh = P(j.shoulder), hip = P(j.hip), knee = P(j.knee), ankle = P(j.ankle);
  const thigh = dist(hip, knee);
  if (!thigh || !dist(knee, ankle)) return 'hidden';
  if (visOf(pose[o.hip]) >= s.minVisibility && Math.abs(P(o.hip).x - hip.x) / thigh > s.maxHipGap) return 'not-side-on';
  return { kneeDeg: angleAt(hip, knee, ankle), hipDeg: angleAt(sh, hip, knee) };
}

export class HingeChecker {
  private reps: HingeRep[] = [];
  /** 'top' = standing, waiting to go down; 'down' = rep started from standing; 'up' = rep started at the bottom. */
  private phase: 'wait' | 'top' | 'down' | 'up' = 'wait';
  private repStart = 0;
  private reachedBottom = false;
  private buf: number[] = [];
  private status: HingeStatus = 'starting';
  constructor(
    private readonly aspect: number,
    private readonly s: HingeSettings = HINGE_SETTINGS,
  ) {}

  push(t: number, pose: PosePoint[] | null): HingeSnapshot {
    const f = hingeFrame(pose, this.aspect, this.s);
    if (typeof f === 'string') {
      this.status = f;
      return this.snapshot();
    }
    const top = f.hipDeg >= this.s.topHipDeg, bottom = f.hipDeg < this.s.bottomHipDeg;
    if (this.phase === 'wait') {
      if (top) this.phase = 'top';
      else if (bottom) this.start(t, 'up');
    } else if (this.phase === 'top') {
      if (bottom) this.start(t, 'down');
    }
    if (this.phase === 'down' || this.phase === 'up') {
      this.buf.push(f.kneeDeg);
      if (bottom) this.reachedBottom = true;
      if (top) {
        this.close(t);
        this.phase = 'top';
      } else if (t - this.repStart > this.s.maxRepSec) this.phase = 'wait';
    }
    this.status = this.phase === 'down' || this.phase === 'up' ? 'moving' : this.phase === 'top' ? 'ready' : 'starting';
    return this.snapshot();
  }

  /** For a clip that ends mid-rep: close the open rep as if the lifter stood up. */
  finish(t: number): HingeSnapshot {
    if (this.phase === 'down' || this.phase === 'up') this.close(t);
    this.phase = 'wait';
    return this.snapshot();
  }

  private start(t: number, phase: 'down' | 'up') {
    this.phase = phase;
    this.repStart = t;
    this.reachedBottom = true;
    this.buf = [];
  }

  private close(t: number) {
    const secs = t - this.repStart;
    if (this.reachedBottom && this.buf.length && secs >= this.s.minRepSec && secs <= this.s.maxRepSec) {
      const kneeDeg = percentile(this.buf, 0.1);
      this.reps.push({ t, kneeDeg, warn: kneeDeg < this.s.minKneeDeg });
    }
  }

  private snapshot(): HingeSnapshot {
    return { status: this.status, reps: [...this.reps] };
  }
}
