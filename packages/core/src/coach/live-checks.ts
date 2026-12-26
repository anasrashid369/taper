/*
 * One interface over the camera form checks, so the camera screen can run any of them the same way:
 * feed a pose per frame, read back a status and the finished reps with their notes. Notes are
 * worded as suggestions, never as a diagnosis.
 */
import { HingeChecker } from './hinge';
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

export type LiveCheckKind = 'hinge';

export const LIVE_CHECKS: Record<LiveCheckKind, { name: string; view: 'side' | 'front' | 'any'; tested: string }> = {
  hinge: {
    name: 'Hip hinge: deadlift or Romanian deadlift',
    view: 'side',
    tested:
      'Knee bend, tested on 2 people kept out of threshold tuning (MyDeadlift, side view): flagged 20 of 20 “knees past toes” reps, but also 8 of 20 good reps, so expect false alarms. These 2 people were scored twice while the check was being designed, so the result may be optimistic. Not tested on real phone use.',
  },
};

export const NOTES = {
  kneesBent: 'Your knees bent a lot for a hinge. Try pushing your hips back and keeping your shins more upright.',
} as const;

export function makeLiveCheck(kind: LiveCheckKind, aspect: number): LiveCheck {
  switch (kind) {
    case 'hinge': {
      const c = new HingeChecker(aspect);
      return {
        push(t, pose) {
          const s = c.push(t, pose);
          return { status: s.status, reps: s.reps.map((r) => ({ notes: r.warn ? [NOTES.kneesBent] : [] })) };
        },
      };
    }
  }
}
