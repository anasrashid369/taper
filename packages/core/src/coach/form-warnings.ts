/*
 * Simple form rules for the camera lab. EXPERIMENTAL: ACCURACY NOT TESTED. The thresholds are round
 * numbers chosen by hand, not tuned or measured on any data; the screen says so next to every note.
 * - Push-up, side view: hips sagging below the shoulder-to-ankle line.
 * - Curl, side view: the elbow drifting forward, or the torso swinging.
 * - Bent-over row, side view: the torso rising during the pull.
 * - Squat, front view: knees caving in, narrower than the ankles.
 * Known limit: the side (left or right arm) is picked afresh each frame, so one-arm curls or rows
 * can switch arms mid-rep.
 * Pure: no camera, no DOM.
 */
import { angleAt, bestSide, dist, fromVertical, LM, percentile, pt, visOf, type Joint, type Pt } from './pose-math';
import { SquatCounter, type PosePoint } from './squat-counter';

export const WARNING_SETTINGS = {
  minVisibility: 0.5,
  /** Side-on: the two hips (or shoulders) closer than this, in torso lengths. */
  maxSideGap: 0.35,
  /** Front-on: the two hips farther apart than this, in torso lengths. */
  minFrontGap: 0.3,
  minRepSec: 0.5,
  maxRepSec: 10,
  pushup: { topElbowDeg: 150, bottomElbowDeg: 110, maxHipSag: 0.25 },
  curl: { extendedElbowDeg: 140, flexedElbowDeg: 70, maxUpperArmDeg: 35, maxTorsoSwingDeg: 15 },
  row: { extendedElbowDeg: 140, flexedElbowDeg: 100, maxTorsoRiseDeg: 20 },
  kneesIn: { minKneeToAnkle: 0.75, minAnkleToHip: 0.5, minFrames: 3 },
} as const;

export type WarningStatus = 'starting' | 'ready' | 'moving' | 'hidden' | 'not-side-on' | 'not-front-on';
export interface WarningRep {
  t: number;
  /** Ids of the rules this rep broke, e.g. 'hipSag'. */
  flags: string[];
  /** The measured values behind the flags, for display and tests. */
  values: Record<string, number>;
}
export interface WarningSnapshot {
  status: WarningStatus;
  reps: WarningRep[];
}

const W = WARNING_SETTINGS;

/** Read one side of the body side-on, or say why not. */
function sideOn(pose: PosePoint[] | null, aspect: number, joints: readonly Joint[]) {
  if (!pose || pose.length < 33) return 'hidden' as const;
  const side = bestSide(pose, joints, W.minVisibility);
  if (!side) return 'hidden' as const;
  const j = LM[side], o = LM[side === 'l' ? 'r' : 'l'];
  const P = (i: number) => pt(pose, i, aspect);
  const torso = dist(P(j.shoulder), P(j.hip));
  if (!torso) return 'hidden' as const;
  if (visOf(pose[o.hip]) >= W.minVisibility && Math.abs(P(o.hip).x - P(j.hip).x) / torso > W.maxSideGap) return 'not-side-on' as const;
  const get = (k: Joint) => P(j[k]);
  return { get, torso };
}

type Frame = { primary: number; m: Record<string, number> };
type Reader = (pose: PosePoint[] | null, aspect: number) => Frame | 'hidden' | 'not-side-on' | 'not-front-on';

/**
 * A rep on one joint angle: from `rest` (at or past `restDeg`) through `work` (at or past `workDeg`)
 * and back to rest. `rest` is the larger angle for every exercise here (arm straight).
 */
/** Resting frames kept before a rep, as its starting reference. */
const REST_FRAMES = 3;

class AngleReps {
  private phase: 'wait' | 'rest' | 'out' | 'back' = 'wait';
  private start = 0;
  private buf: Record<string, number>[] = [];
  private status: WarningStatus = 'starting';
  readonly reps: WarningRep[] = [];
  constructor(
    private readonly read: Reader,
    private readonly aspect: number,
    private readonly restDeg: number,
    private readonly workDeg: number,
    private readonly judge: (frames: Record<string, number>[]) => Omit<WarningRep, 't'>,
  ) {}

  push(t: number, pose: PosePoint[] | null): WarningSnapshot {
    const f = this.read(pose, this.aspect);
    if (typeof f === 'string') {
      this.status = f;
      return this.snapshot();
    }
    const atRest = f.primary >= this.restDeg, atWork = f.primary <= this.workDeg;
    if (this.phase === 'wait' || this.phase === 'rest') {
      if (atRest) {
        // Keep the last few resting frames: the rules compare the rep with where it started.
        this.buf = this.phase === 'rest' ? [...this.buf.slice(-(REST_FRAMES - 1)), f.m] : [f.m];
        this.phase = 'rest';
        this.start = t;
      } else if (this.phase === 'rest') {
        this.phase = 'out';
        this.buf.push(f.m);
      }
    } else {
      this.buf.push(f.m);
      if (atWork) this.phase = 'back';
      if (atRest) {
        const secs = t - this.start;
        if (this.phase === 'back' && secs >= W.minRepSec && secs <= W.maxRepSec) this.reps.push({ t, ...this.judge(this.buf) });
        this.phase = 'rest';
        this.start = t;
        this.buf = [f.m];
      } else if (t - this.start > W.maxRepSec) this.phase = 'wait';
    }
    this.status = this.phase === 'wait' ? 'starting' : this.phase === 'rest' ? 'ready' : 'moving';
    return this.snapshot();
  }

  private snapshot(): WarningSnapshot {
    return { status: this.status, reps: [...this.reps] };
  }
}

const col = (frames: Record<string, number>[], k: string) => frames.map((f) => f[k]!).filter(Number.isFinite);

/** Hip offset below the shoulder-to-ankle line, in torso lengths (positive = sagging toward the floor). */
export function hipSag(sh: Pt, hip: Pt, ankle: Pt, torso: number): number {
  if (Math.abs(ankle.x - sh.x) < 1e-6) return NaN;
  const lineY = sh.y + ((ankle.y - sh.y) * (hip.x - sh.x)) / (ankle.x - sh.x);
  return (hip.y - lineY) / torso;
}

export class PushupChecker extends AngleReps {
  constructor(aspect: number) {
    super(
      (pose, a) => {
        const s = sideOn(pose, a, ['shoulder', 'elbow', 'wrist', 'hip', 'ankle']);
        if (typeof s === 'string') return s;
        const sh = s.get('shoulder'), hip = s.get('hip'), ankle = s.get('ankle');
        // A push-up body is roughly level: steeper than 45 degrees (standing, kneeling up) is not judged.
        if (Math.abs(ankle.y - sh.y) > Math.abs(ankle.x - sh.x)) return 'not-side-on';
        return { primary: angleAt(sh, s.get('elbow'), s.get('wrist')), m: { sag: hipSag(sh, hip, ankle, s.torso) } };
      },
      aspect, W.pushup.topElbowDeg, W.pushup.bottomElbowDeg,
      (fr) => {
        const sag = percentile(col(fr, 'sag'), 0.9);
        return { flags: sag > W.pushup.maxHipSag ? ['hipSag'] : [], values: { sag } };
      },
    );
  }
}

export class CurlChecker extends AngleReps {
  constructor(aspect: number) {
    super(
      (pose, a) => {
        const s = sideOn(pose, a, ['shoulder', 'elbow', 'wrist', 'hip']);
        if (typeof s === 'string') return s;
        const sh = s.get('shoulder'), el = s.get('elbow');
        const hip = s.get('hip');
        // The upper arm against the torso (not against vertical), so leaning back alone is not "drift".
        // Torso tilt is signed (forward and back are opposite), so a rock both ways counts in full.
        const tilt = (Math.atan2(sh.x - hip.x, hip.y - sh.y) * 180) / Math.PI;
        return { primary: angleAt(sh, el, s.get('wrist')), m: { upperArm: angleAt(hip, sh, el), torso: tilt } };
      },
      aspect, W.curl.extendedElbowDeg, W.curl.flexedElbowDeg,
      (fr) => {
        const upperArm = percentile(col(fr, 'upperArm'), 0.9);
        const t = col(fr, 'torso');
        const swing = percentile(t, 0.9) - percentile(t, 0.1);
        const flags = [...(upperArm > W.curl.maxUpperArmDeg ? ['elbowDrift'] : []), ...(swing > W.curl.maxTorsoSwingDeg ? ['torsoSwing'] : [])];
        return { flags, values: { upperArm, swing } };
      },
    );
  }
}

export class RowChecker extends AngleReps {
  constructor(aspect: number) {
    super(
      (pose, a) => {
        const s = sideOn(pose, a, ['shoulder', 'elbow', 'wrist', 'hip']);
        if (typeof s === 'string') return s;
        const sh = s.get('shoulder');
        return { primary: angleAt(sh, s.get('elbow'), s.get('wrist')), m: { torso: fromVertical(s.get('hip'), sh) } };
      },
      aspect, W.row.extendedElbowDeg, W.row.flexedElbowDeg,
      (fr) => {
        // Bent over, the torso is far from vertical; rising means the angle drops below where the rep began.
        const t = col(fr, 'torso');
        const rise = percentile(t.slice(0, REST_FRAMES), 0.5) - percentile(t, 0.1); // start: median of the last resting frames
        return { flags: rise > W.row.maxTorsoRiseDeg ? ['torsoRise'] : [], values: { rise } };
      },
    );
  }
}

/** Knee gap over ankle gap, front-on, or why it can't be read. */
export function kneeToAnkle(pose: PosePoint[] | null, aspect: number): number | 'hidden' | 'not-front-on' | 'narrow' {
  if (!pose || pose.length < 33) return 'hidden';
  const need = [LM.l.hip, LM.r.hip, LM.l.knee, LM.r.knee, LM.l.ankle, LM.r.ankle, LM.l.shoulder, LM.r.shoulder];
  if (need.some((i) => visOf(pose[i]) < W.minVisibility)) return 'hidden';
  const P = (i: number) => pt(pose, i, aspect);
  const torso = dist(P(LM.l.shoulder), P(LM.l.hip));
  if (!torso || Math.abs(P(LM.l.hip).x - P(LM.r.hip).x) / torso < W.minFrontGap) return 'not-front-on';
  const ankles = Math.abs(P(LM.l.ankle).x - P(LM.r.ankle).x);
  // Feet close together: a few pixels of noise would swing the ratio, so don't read it.
  if (ankles < W.kneesIn.minAnkleToHip * Math.abs(P(LM.l.hip).x - P(LM.r.hip).x)) return 'narrow';
  return Math.abs(P(LM.l.knee).x - P(LM.r.knee).x) / ankles;
}

/** Squat from the front: reps from the existing counter, plus a knees-caving flag. */
export class KneesInChecker {
  private readonly counter: SquatCounter;
  private ratios: number[] = [];
  private seen = 0;
  private view: 'ok' | 'not-front-on' = 'ok';
  readonly reps: WarningRep[] = [];
  constructor(private readonly aspect: number) {
    this.counter = new SquatCounter(aspect);
  }

  push(t: number, pose: PosePoint[] | null): WarningSnapshot {
    const snap = this.counter.push(t, pose);
    const r = kneeToAnkle(pose, this.aspect);
    this.view = r === 'not-front-on' ? 'not-front-on' : 'ok';
    if (snap.status === 'moving' && typeof r === 'number') this.ratios.push(r);
    while (this.seen < this.counter.reps.length) {
      const rep = this.counter.reps[this.seen++]!;
      // A rep seen side-on, or with the feet together, was never judged: say so rather than pass it.
      if (this.ratios.length < W.kneesIn.minFrames) {
        this.reps.push({ t: rep.t, flags: ['notChecked'], values: { ratio: NaN } });
      } else {
        const ratio = percentile(this.ratios, 0.1);
        this.reps.push({ t: rep.t, flags: ratio < W.kneesIn.minKneeToAnkle ? ['kneesIn'] : [], values: { ratio } });
      }
      this.ratios = [];
    }
    if (snap.status !== 'moving' && snap.status !== 'hidden') this.ratios = [];
    const status: WarningStatus = snap.status === 'hidden' ? 'hidden' : this.view === 'not-front-on' ? 'not-front-on' : snap.status;
    return { status, reps: [...this.reps] };
  }
}
