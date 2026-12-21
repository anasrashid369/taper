import { addDays } from '../../domain/dates';
import { averageWeight, gainRateBand } from '../../domain/body';
import { hasStarted, intake, monthsTraining, programmeWeek } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { fixed, signed } from '../../util/format';

/** Compares two 7-day weight averages, two weeks apart, with the healthy gain band for this stage. */
export class ScaleTrendRule implements Rule {
  readonly id = 'scale-trend';

  evaluate(ctx: PlanContext): Advice[] {
    const t = ctx.thresholds;
    if (!hasStarted(ctx) || programmeWeek(ctx) < t.scaleFromWeek) return [];
    const recent = ctx.weights.filter((w) => w.date >= addDays(ctx.today, -21)).length;
    if (recent < t.minWeighIns) return [];

    const now = averageWeight(ctx.weights, ctx.today);
    const before = averageWeight(ctx.weights, addDays(ctx.today, -14));
    if (now === null || before === null) return [];

    const rate = (now - before) / 2;
    const [low, high] = gainRateBand(monthsTraining(ctx));
    const step = ctx.targets.kcalStep;
    const carbs = Math.round(step / 4.3);
    const trend = `Your 7-day average went from ${fixed(before)} to ${fixed(now)} kg over two weeks.`;

    if (rate < low - t.slowMargin) {
      if (intake(ctx)?.underEating) return []; // IntakeRule already explains this: eat the target first
      return [{
        id: 'kcal-up',
        severity: 'act',
        title: `Weight is ${rate <= 0.02 ? 'flat' : 'rising slowly'}: ${signed(rate)} kg a week`,
        body: `${trend} The plan expects ${low}-${high} kg a week at this stage, and you are eating your target, so raise calories by ${step} (${carbs} g of carbs).`,
        action: { label: `Raise target by ${step} kcal`, action: { type: 'adjustCalories', deltaKcal: step, deltaCarbsG: carbs } },
      }];
    }
    if (rate > high + t.fastMargin) {
      return [{
        id: 'kcal-down',
        severity: 'watch',
        title: `Gaining fast: ${signed(rate)} kg a week`,
        body: `${trend} The plan allows up to ${high} kg a week; faster than that is mostly fat. Trim ${step} kcal (${carbs} g of carbs) and check again in two weeks.`,
        action: { label: `Lower target by ${step} kcal`, action: { type: 'adjustCalories', deltaKcal: -step, deltaCarbsG: -carbs } },
      }];
    }
    return [{
      id: 'scale-ok',
      severity: 'good',
      title: `Scale is on plan: ${signed(rate)} kg a week`,
      body: `${trend} That is inside the ${low}-${high} kg band. Change nothing.`,
    }];
  }
}
