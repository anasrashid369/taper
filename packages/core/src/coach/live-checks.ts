/*
 * One interface over the camera form checks, so the camera screen can run any of them the same way:
 * feed a pose per frame, read back a status and the finished reps with their notes. Notes are
 * worded as suggestions, never as a diagnosis.
 */
import { CurlChecker, KneesInChecker, PushupChecker, RowChecker, type WarningRep } from './form-warnings';
import { HingeChecker } from './hinge';
import { SquatFormChecker } from './squat-form';
import type { PosePoint } from './squat-counter';

export type LiveStatus = 'starting' | 'ready' | 'moving' | 'hidden' | 'not-side-on' | 'not-front-on';

export interface LiveRep {
  /** Notes for this rep, empty when nothing was flagged. */
  notes: string[];
}

export interface LiveSnapshot {
  status: LiveStatus;
  reps: LiveRep[];
}

export interface LiveCheck {
  push(t: number, pose: PosePoint[] | null): LiveSnapshot;
}

export type LiveCheckKind = 'squat' | 'hinge' | 'squat-front' | 'pushup' | 'curl' | 'row';

/** Shown with the rules in form-warnings.ts, whose limits were picked by hand. */
export const UNTESTED = 'Experimental: accuracy not tested. A simple rule with hand-picked limits; it has not been checked against any data.';

export const LIVE_CHECKS: Record<LiveCheckKind, { name: string; view: 'side' | 'front' | 'any'; tested: string }> = {
  squat: {
    name: 'Squat: depth and forward lean',
    view: 'side',
    tested:
      'Tested on a public set of squat body points, on people kept out of tuning. Depth: flagged 9 of 17 shallow reps (2 people) and 6 of 121 good ones, so it misses about half. Forward lean: flagged 10 of 10 “good morning” reps, all from 1 person, and 0 of 144 good reps. Not tested on real phone use.',
  },
  hinge: {
    name: 'Hip hinge: deadlift or Romanian deadlift',
    view: 'side',
    tested:
      'Knee bend, tested on 2 people kept out of threshold tuning (MyDeadlift, side view): flagged 20 of 20 “knees past toes” reps, but also 8 of 20 good reps, so expect false alarms. These 2 people were scored twice while the check was being designed, so the result may be optimistic. Not tested on real phone use.',
  },
  'squat-front': { name: 'Squat from the front: knees caving in', view: 'front', tested: UNTESTED },
  pushup: { name: 'Push-up: hips sagging', view: 'side', tested: UNTESTED },
  curl: { name: 'Biceps curl: elbow drifting or body swinging', view: 'side', tested: UNTESTED },
  row: { name: 'Bent-over row: torso rising', view: 'side', tested: UNTESTED },
};


export const NOTES = {
  notParallel: 'Your hips may have stayed a little above your knees at the bottom. If it feels comfortable, try sitting a little deeper.',
  leanForward: 'Your chest tipped forward a lot more than your shins. Try keeping your chest up as you sit down.',
  kneesBent: 'Your knees bent a lot for a hinge. Try pushing your hips back and keeping your shins more upright.',
  kneesIn: 'Your knees seemed to move inward, closer together than your feet. Try pushing them out in line with your toes.',
  hipSag: 'Your hips seemed to sag below the line from shoulders to ankles. Try tightening your stomach and glutes.',
  elbowDrift: 'Your elbow seemed to move forward during the curl. Try keeping it close to your side.',
  torsoSwing: 'Your body seemed to swing to help the weight up. Try a lighter weight and keep your torso still.',
  torsoRise: 'Your chest seemed to rise as you pulled. Try keeping your back at the same angle through the row.',
  notChecked: 'Not checked: face the camera with your feet about hip-width apart for this check.',
} as const;

function fromWarnings(c: { push(t: number, p: PosePoint[] | null): { status: LiveStatus; reps: WarningRep[] } }): LiveCheck {
  return {
    push(t, pose) {
      const s = c.push(t, pose);
      return { status: s.status, reps: s.reps.map((r) => ({ notes: r.flags.map((f) => NOTES[f as keyof typeof NOTES]) })) };
    },
  };
}

export function makeLiveCheck(kind: LiveCheckKind, aspect: number): LiveCheck {
  switch (kind) {
    case 'squat': {
      const c = new SquatFormChecker(aspect);
      return {
        push(t, pose) {
          const s = c.push(t, pose);
          return {
            status: s.status,
            reps: s.reps.map((r) => ({ notes: [...(r.depthWarn ? [NOTES.notParallel] : []), ...(r.leanWarn ? [NOTES.leanForward] : [])] })),
          };
        },
      };
    }
    case 'hinge': {
      const c = new HingeChecker(aspect);
      return {
        push(t, pose) {
          const s = c.push(t, pose);
          return { status: s.status, reps: s.reps.map((r) => ({ notes: r.warn ? [NOTES.kneesBent] : [] })) };
        },
      };
    }
    case 'squat-front':
      return fromWarnings(new KneesInChecker(aspect));
    case 'pushup':
      return fromWarnings(new PushupChecker(aspect));
    case 'curl':
      return fromWarnings(new CurlChecker(aspect));
    case 'row':
      return fromWarnings(new RowChecker(aspect));
  }
}
