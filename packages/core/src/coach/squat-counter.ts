/*
 * Squat rep counter. Pure: no camera, no DOM. Feed it one pose per video frame and it says how many
 * full reps it has seen, or that it cannot see the legs. Ported from the v0 app's coach math
 * (One Euro smoothing, a top-bottom-top rep state machine, a visibility gate), with one change:
 * depth is the hip's height above the knee divided by the thigh length measured while standing,
 * which reads the same from the side and from the front. The v0 knee angle only worked side-on.
 */

/** One landmark in MediaPipe's normalised image coordinates (0..1), y pointing down. */
export interface PosePoint {
  x: number;
  y: number;
  visibility?: number;
}

/** MediaPipe Pose landmark indices used here. */
const HIP = { l: 23, r: 24 } as const;
const KNEE = { l: 25, r: 26 } as const;
const ANKLE = { l: 27, r: 28 } as const;
type Side = 'l' | 'r';

export const SQUAT_SETTINGS = {
  /** A joint counts as seen at this MediaPipe visibility or above. */
  minVisibility: 0.5,
  /** Hip height above the knee, in thigh lengths: at or above this you are standing. */
  top: 0.8,
  /** Below this a rep has started (the gap to `top` stops jitter from starting reps). */
  start: 0.7,
  /** At or below this at the bottom the rep was full depth (hip about level with the knee). From the v0 app. */
  full: 0.27,
  /** The legs may drop out of view this long before the counter stops and says so. */
  hiddenGraceSec: 0.4,
  /** Faster than this, top to top, is noise, not a rep. */
  minRepSec: 0.6,
  /** Slower than this, top to top, and the rep is dropped. */
  maxRepSec: 20,
  /** A knee straighter than this (2D angle) means the leg is straight, so the thigh can be measured. */
  straightKneeDeg: 155,
} as const;

export type SquatSettings = typeof SQUAT_SETTINGS;

export type CounterStatus =
  /** No standing thigh length yet: the person should stand tall in view. */
  | 'starting'
  /** Standing; waiting for the next rep. */
  | 'ready'
  /** In a rep. */
  | 'moving'
  /** Hips, knees or ankles not in view: nothing is counted. */
  | 'hidden';

export interface SquatRep {
  /** Time of the deepest point, in seconds. */
  t: number;
  /** Depth at the bottom, in thigh lengths above the knee (lower is deeper). */
  bottom: number;
  full: boolean;
}

export interface CounterSnapshot {
  status: CounterStatus;
  /** Full reps counted. */
  reps: number;
  /** Reps that came back up without reaching full depth. Not counted. */
  shallow: number;
  /** 0 standing .. 1 full depth, or null when unknown. For a depth meter. */
  depth: number | null;
  /** The last finished rep, full or not. */
  last: SquatRep | null;
  /** Which legs were used on this frame. */
  sides: Side[];
}

/** One Euro filter (Casiez et al. 2012): smooth when still, quick when moving. Same constants as v0. */
class OneEuro {
  private x: number | null = null;
  private dx = 0;
  private t = 0;
  constructor(
    private readonly minCutoff = 1.6,
    private readonly beta = 0.05,
  ) {}
  private static alpha(cutoff: number, dt: number) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }
  reset() {
    this.x = null;
    this.dx = 0;
  }
  filter(v: number, t: number): number {
    if (this.x === null) {
      this.x = v;
      this.t = t;
      return v;
    }
    const dt = Math.max(1e-3, t - this.t);
    this.t = t;
    this.dx += OneEuro.alpha(1, dt) * ((v - this.x) / dt - this.dx);
    this.x += OneEuro.alpha(this.minCutoff + this.beta * Math.abs(this.dx), dt) * (v - this.x);
    return this.x;
  }
}

const inFrame = (p: PosePoint) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

function kneeAngle(hip: PosePoint, knee: PosePoint, ankle: PosePoint, ar: number): number {
  const ax = (hip.x - knee.x) * ar, ay = hip.y - knee.y, bx = (ankle.x - knee.x) * ar, by = ankle.y - knee.y;
  const d = Math.hypot(ax, ay) * Math.hypot(bx, by);
  if (!d) return 180;
  return (Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / d))) * 180) / Math.PI;
}

export class SquatCounter {
  private readonly s: SquatSettings;
  private readonly smooth = new OneEuro();
  /** Standing thigh length per leg, in image heights. */
  private thigh: Partial<Record<Side, number>> = {};
  private phase: 'wait' | 'top' | 'move' = 'wait';
  private repStart = 0;
  private bottom = Infinity;
  private bottomT = 0;
  private lastSeen = -Infinity;
  private snap: CounterSnapshot = { status: 'starting', reps: 0, shallow: 0, depth: null, last: null, sides: [] };
  readonly reps: SquatRep[] = [];

  /** `aspect` is the video's width / height, so distances across and down the image compare fairly. */
  constructor(
    private readonly aspect = 1,
    settings: Partial<SquatSettings> = {},
  ) {
    this.s = { ...SQUAT_SETTINGS, ...settings };
  }

  get snapshot(): CounterSnapshot {
    return this.snap;
  }

  /** The legs whose hip, knee and ankle are all in view. */
  private visibleSides(pose: readonly PosePoint[]): Side[] {
    return (['l', 'r'] as const).filter((side) =>
      [HIP[side], KNEE[side], ANKLE[side]].every((i) => {
        const p = pose[i];
        return p !== undefined && (p.visibility ?? 1) >= this.s.minVisibility && inFrame(p);
      }),
    );
  }

  /** Feeds one frame. `pose` is the 33 MediaPipe landmarks, or null when no person was found. */
  push(t: number, pose: readonly PosePoint[] | null): CounterSnapshot {
    const sides = pose ? this.visibleSides(pose) : [];
    if (!pose || !sides.length) {
      // A short dropout is ignored; a longer one stops counting, and any rep in progress is dropped.
      if (t - this.lastSeen > this.s.hiddenGraceSec) {
        this.phase = 'wait';
        this.smooth.reset();
        this.snap = { ...this.snap, status: 'hidden', depth: null, sides: [] };
      }
      return this.snap;
    }
    this.lastSeen = t;

    // Measure each visible thigh while its leg is straight; keep a slow average so stepping closer or back adapts.
    const heights: number[] = [];
    for (const side of sides) {
      const hip = pose[HIP[side]]!, knee = pose[KNEE[side]]!, ankle = pose[ANKLE[side]]!;
      const len = Math.hypot((hip.x - knee.x) * this.aspect, hip.y - knee.y);
      if (kneeAngle(hip, knee, ankle, this.aspect) >= this.s.straightKneeDeg && hip.y < knee.y) {
        const prev = this.thigh[side];
        this.thigh[side] = prev === undefined ? len : prev * 0.9 + len * 0.1;
      }
      const ref = this.thigh[side];
      if (ref && ref > 0.02) heights.push((knee.y - hip.y) / ref);
    }
    if (!heights.length) {
      this.snap = { ...this.snap, status: 'starting', depth: null, sides };
      return this.snap;
    }

    const h = this.smooth.filter(heights.reduce((a, b) => a + b, 0) / heights.length, t);
    const s = this.s;
    let last = this.snap.last;
    let { reps, shallow } = this.snap;

    if (this.phase === 'wait') {
      if (h >= s.top) this.phase = 'top';
    } else if (this.phase === 'top') {
      if (h < s.start) {
        this.phase = 'move';
        this.repStart = t;
        this.bottom = h;
        this.bottomT = t;
      } else if (h >= s.top) this.repStart = t;
    } else {
      if (h < this.bottom) {
        this.bottom = h;
        this.bottomT = t;
      }
      if (t - this.repStart > s.maxRepSec) this.phase = 'wait';
      else if (h >= s.top) {
        if (t - this.repStart >= s.minRepSec) {
          const rep = { t: this.bottomT, bottom: Math.round(this.bottom * 100) / 100, full: this.bottom <= s.full };
          this.reps.push(rep);
          last = rep;
          if (rep.full) reps++;
          else shallow++;
        }
        this.phase = 'top';
        this.repStart = t;
      }
    }

    const depth = Math.max(0, Math.min(1, (s.top - h) / (s.top - s.full)));
    const status: CounterStatus = this.phase === 'move' ? 'moving' : this.phase === 'top' ? 'ready' : 'starting';
    this.snap = { status, reps, shallow, depth, last, sides };
    return this.snap;
  }
}
