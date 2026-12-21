import { addDays } from '../../domain/dates';
import { exerciseName, hasStarted, isDeloadActive, stalledLifts, trainingWeekStreak } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { fixed, shortDate } from '../../util/format';

/** Calls a light week when several main lifts stall or after a long block of hard weeks. */
export class DeloadRule implements Rule {
  readonly id = 'deload';

  evaluate(ctx: PlanContext): Advice[] {
    const t = ctx.thresholds;
    if (isDeloadActive(ctx) && ctx.deload) {
      return [{
        id: 'deload-on',
        severity: 'watch',
        title: 'Deload week is on',
        body: `Until ${shortDate(ctx.deload.to)}: about 40% fewer sets and 10% lighter weights. Move well; do not chase numbers.`,
        action: { label: 'End deload', action: { type: 'endDeload' } },
      }];
    }
    if (!hasStarted(ctx)) return [];
    const recentDeload = ctx.deload !== null && ctx.deload.to >= addDays(ctx.today, -21);
    if (recentDeload) return [];

    const start = { label: 'Start a deload week', action: { type: 'startDeload', days: t.deloadDays } as const };
    const stalls = stalledLifts(ctx);
    if (stalls.length >= t.stallsForDeload) {
      const names = stalls.slice(0, 3).map((s) => exerciseName(ctx, s.exerciseId)).join(', ');
      return [{
        id: 'deload',
        severity: 'act',
        title: `${stalls.length} main lifts have stalled`,
        body: `${names}: no new best in the last ${t.stallWindow} sessions. A planned light week lets recovery catch up, and you usually jump past the old numbers after it.`,
        action: start,
      }];
    }
    const streak = trainingWeekStreak(ctx);
    if (streak >= t.weeksBeforeDeload) {
      return [{
        id: 'deload',
        severity: 'watch',
        title: `${streak} hard weeks in a row`,
        body: `After ${t.weeksBeforeDeload} straight weeks, one light week keeps joints happy and strength climbing. It cuts sets by about 40% and weights by 10%.`,
        action: start,
      }];
    }
    const [only] = stalls;
    if (only) {
      return [{
        id: `stall-${only.exerciseId}`,
        severity: 'watch',
        title: `${exerciseName(ctx, only.exerciseId)} has stalled`,
        body: `Your best estimated max was ${fixed(only.priorBest)} kg and the last ${t.stallWindow} sessions reached ${fixed(only.recentBest)} kg. Keep the weight and chase one extra rep per set. Check sleep and food first.`,
      }];
    }
    return [];
  }
}
