import { estimateOneRepMax, oneRepMaxSeries, doneSets } from '../../domain/training';
import type { Session } from '../../domain/types';
import { exerciseName, intake, isDeloadActive, monthsTraining, stalledLifts } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';

/** Rough Phase 1 exit markers from the plan. Guides, not deadlines. */
export const PHASE_ONE_MARKERS = [
  { id: 'bench', label: 'Bench press 55 kg for 5', weightKg: 55, reps: 5 },
  { id: 'squat', label: 'Squat 80 kg for 5', weightKg: 80, reps: 5 },
  { id: 'pullup', label: '6 strict pull-ups', weightKg: 0, reps: 6 },
] as const;

/** Best strict pull-up reps in any logged session (added weight counts as strict). */
function bestPullups(sessions: readonly Session[]): number {
  return Math.max(0, ...sessions.flatMap((s) => s.entries.filter((e) => e.exerciseId === 'pullup').flatMap(doneSets).map((t) => t.reps)));
}

/** Each Phase 1 marker and whether the logs show it reached. */
export function phaseOneMarkerStatus(sessions: readonly Session[]): Array<{ label: string; met: boolean }> {
  return PHASE_ONE_MARKERS.map((m) => {
    if (m.id === 'pullup') return { label: m.label, met: bestPullups(sessions) >= m.reps };
    const best = Math.max(0, ...oneRepMaxSeries(sessions, m.id).map((p) => p.e1rm));
    return { label: m.label, met: best >= estimateOneRepMax(m.weightKg, m.reps) - 0.01 };
  });
}

const markersMet = (ctx: PlanContext): string[] => phaseOneMarkerStatus(ctx.sessions).filter((m) => m.met).map((m) => m.label);

/**
 * Moves a beginner on when progress stalls, not when the calendar says so: several main lifts stuck
 * for three sessions while food is on target, ideally with most of the strength markers reached.
 */
export class PhaseUpRule implements Rule {
  readonly id = 'phase-up';

  evaluate(ctx: PlanContext): Advice[] {
    if (ctx.phase !== 1 || isDeloadActive(ctx) || monthsTraining(ctx) < 3) return [];
    const met = markersMet(ctx);
    const stalls = stalledLifts(ctx);
    const markers = `Strength markers reached: ${met.length} of ${PHASE_ONE_MARKERS.length}${met.length ? ` (${met.join(', ')})` : ''}.`;

    if (stalls.length >= ctx.thresholds.stallsForDeload) {
      if (intake(ctx)?.underEating) return []; // a food problem first, not a programme problem
      const names = stalls.slice(0, 3).map((s) => exerciseName(ctx, s.exerciseId)).join(', ');
      const ready = met.length >= 2 || monthsTraining(ctx) >= 5;
      return [{
        id: 'phase-up',
        severity: ready ? 'act' : 'watch',
        title: ready ? 'Time to move to Phase 2' : 'Phase 1 progress has slowed',
        body: ready
          ? `${names} have stopped improving although you are eating your target. ${markers} Phase 2 adds sets and heavier weights on the same four days.`
          : `${names} have stopped improving. ${markers} Take the deload first and check sleep; if the lifts are still stuck in three weeks, move to Phase 2.`,
        action: ready ? { label: 'Start Phase 2', action: { type: 'setPhase', phase: 2 } } : undefined,
      }];
    }
    if (met.length === PHASE_ONE_MARKERS.length) {
      return [{
        id: 'phase-markers',
        severity: 'good',
        title: 'All Phase 1 strength markers reached',
        body: 'Bench, squat and pull-ups are where the plan expects at the end of Phase 1. Keep going while the lifts still climb; the review will say when to move on.',
      }];
    }
    return [];
  }
}
