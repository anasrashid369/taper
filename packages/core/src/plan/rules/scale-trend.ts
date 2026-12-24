import { addDays } from '../../domain/dates';
import { averageWeight } from '../../domain/body';
import { describeRateBand, GOAL_INFO } from '../../domain/goals';
import { hasStarted, intake, monthsTraining, programmeWeek } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { fixed, signed } from '../../util/format';

/**
 * Compares two 7-day weight averages, two weeks apart, with the healthy band for the user's goal:
 * a slow gain when building, a 0.5-1% weekly loss when cutting, and a steady scale otherwise.
 */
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

    const goal = GOAL_INFO[ctx.goal];
    const rate = (now - before) / 2;
    const band = goal.rateBand(monthsTraining(ctx), now);
    const [low, high] = band;
    const expected = describeRateBand(band);
    const step = ctx.targets.kcalStep;
    const carbs = Math.round(step / 4.3);
    const trend = `Your 7-day average went from ${fixed(before)} to ${fixed(now)} kg over two weeks.`;
    const perWeek = `${signed(rate)} kg a week`;
    // The margin is small on the side that means "no progress" and wider on the side that means "too fast".
    const cutting = goal.direction < 0;
    const belowBy = cutting ? t.fastMargin : t.slowMargin;
    const aboveBy = cutting ? t.slowMargin : t.fastMargin;

    const raise: Advice['action'] = { label: `Raise target by ${step} kcal`, action: { type: 'adjustCalories', deltaKcal: step, deltaCarbsG: carbs } };
    const lower: Advice['action'] = { label: `Lower target by ${step} kcal`, action: { type: 'adjustCalories', deltaKcal: -step, deltaCarbsG: -carbs } };

    if (rate < low - belowBy) {
      if (intake(ctx)?.underEating) return []; // IntakeRule already explains this: eat the target first
      if (cutting) {
        return [{
          id: 'kcal-up',
          severity: 'watch',
          title: `Losing fast: ${perWeek}`,
          body: `${trend} For your goal the plan expects ${expected}. Faster than that costs muscle and energy, so add ${step} kcal (${carbs} g of carbs).`,
          action: raise,
        }];
      }
      return [{
        id: 'kcal-up',
        severity: goal.direction > 0 ? 'act' : 'watch',
        title: goal.direction > 0 ? `Weight is ${rate <= 0.02 ? 'flat' : 'rising slowly'}: ${perWeek}` : `Weight is drifting down: ${perWeek}`,
        body: `${trend} The plan expects ${expected} at this stage, and you are eating your target, so raise calories by ${step} (${carbs} g of carbs).`,
        action: raise,
      }];
    }
    if (rate > high + aboveBy) {
      if (cutting) {
        return [{
          id: 'kcal-down',
          severity: 'act',
          title: rate >= -0.05 ? `Weight loss has stalled: ${perWeek}` : `Losing slowly: ${perWeek}`,
          body: `${trend} For your goal the plan expects ${expected}. If your food log is honest, trim ${step} kcal (${carbs} g of carbs) and check again in two weeks.`,
          action: lower,
        }];
      }
      return [{
        id: 'kcal-down',
        severity: 'watch',
        title: goal.direction > 0 ? `Gaining fast: ${perWeek}` : `Weight is creeping up: ${perWeek}`,
        body: `${trend} The plan allows ${expected}; faster than that is mostly fat. Trim ${step} kcal (${carbs} g of carbs) and check again in two weeks.`,
        action: lower,
      }];
    }
    return [{
      id: 'scale-ok',
      severity: 'good',
      title: `Scale is on plan: ${perWeek}`,
      body: `${trend} ${onPlanWording(Number(rate.toFixed(2)), band, goal.direction, expected)}`,
    }];
  }
}

/**
 * The rule changes nothing inside the band and also a little either side of it, so the wording says
 * which one it is. `shown` is the rate as the title prints it, so the two never disagree.
 */
function onPlanWording(shown: number, [low, high]: readonly [number, number], direction: number, expected: string): string {
  if (shown >= low && shown <= high) return `The plan expects ${expected}, and this is inside that range. Change nothing.`;
  const above = shown > high;
  const side = direction === 0
    ? `a little ${above ? 'above' : 'below'} that range`
    : `a little ${above === direction > 0 ? 'faster' : 'slower'} than that`;
  return `The plan expects ${expected}. This is ${side}, but close enough that nothing needs changing.`;
}
