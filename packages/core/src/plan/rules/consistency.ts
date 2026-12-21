import { sessionsInWeek, weeklySetsByMuscle } from '../../domain/training';
import { hasStarted, lastFullWeek, programmeWeek } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';

/** Missed sessions last week. */
export class ConsistencyRule implements Rule {
  readonly id = 'consistency';

  evaluate(ctx: PlanContext): Advice[] {
    if (!hasStarted(ctx) || programmeWeek(ctx) < 2) return [];
    const done = sessionsInWeek(ctx.sessions, lastFullWeek(ctx)).length;
    const plan = ctx.plannedSessionsPerWeek;
    if (done <= plan - 2) {
      return [{
        id: 'missed',
        severity: 'act',
        title: `You trained ${done} of ${plan} sessions last week`,
        body: 'Pick fixed days and put them in your calendar. Missing one session is fine; two is a pattern. A short session beats none.',
        action: { label: 'Choose a session', action: { type: 'navigate', to: 'train' } },
      }];
    }
    if (done < plan) {
      return [{
        id: 'missed1',
        severity: 'watch',
        title: `You trained ${done} of ${plan} sessions last week`,
        body: 'One missed session is normal. If you can, make it up on a free day instead of skipping it.',
      }];
    }
    return [];
  }
}

/** Weekly hard sets per muscle against the plan's targets, from Phase 2 on. */
export class VolumeRule implements Rule {
  readonly id = 'volume';

  evaluate(ctx: PlanContext): Advice[] {
    if (!hasStarted(ctx) || ctx.phase < ctx.thresholds.volumeFromPhase) return [];
    const week = lastFullWeek(ctx);
    if (sessionsInWeek(ctx.sessions, week).length < ctx.plannedSessionsPerWeek - 1) return []; // ConsistencyRule covers it
    const sets = weeklySetsByMuscle(ctx.sessions, week, ctx.catalogue);
    const lagging = ctx.setTargets.filter((x) => (sets[x.group] ?? 0) < x.low * ctx.thresholds.lowVolumeRatio).slice(0, 3);
    if (!lagging.length) return [];
    return [{
      id: 'volume',
      severity: 'watch',
      title: `Low volume: ${lagging.map((x) => x.label.toLowerCase()).join(', ')}`,
      body: `${lagging.map((x) => `${x.label}: ${sets[x.group] ?? 0} sets against ${x.low}-${x.high}`).join('. ')}. Add two sets to those exercises next week.`,
    }];
  }
}
