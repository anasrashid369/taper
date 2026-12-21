import { addDays } from '../../domain/dates';
import type { Advice, PlanContext, Rule } from '../types';
import { fixed } from '../../util/format';

export class SleepRule implements Rule {
  readonly id = 'sleep';

  evaluate(ctx: PlanContext): Advice[] {
    const from = addDays(ctx.today, -6);
    const hours = ctx.sleep.filter((s) => s.date >= from && s.date <= ctx.today && s.hours > 0).map((s) => s.hours);
    if (hours.length < 4) return [];
    const avg = hours.reduce((a, b) => a + b, 0) / hours.length;
    if (avg >= ctx.thresholds.minSleepHours) return [];
    return [{
      id: 'sleep',
      severity: 'watch',
      title: `Sleep averages ${fixed(avg)} hours`,
      body: `Muscle is built asleep. Getting to ${ctx.thresholds.minSleepHours} hours is the cheapest gain available: same bedtime, phone away 30 minutes before.`,
    }];
  }
}
