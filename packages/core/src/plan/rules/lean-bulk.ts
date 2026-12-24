/**
 * Rules for the skinny-to-muscular track. The numbers follow the lean-bulk plan the track is built on:
 * judge the scale over three weeks, add food when the gain is too slow, trim it when it is too fast
 * after the first two months, add food again every 5 kg, and suggest a check-up when nothing moves.
 */
import { addDays } from '../../domain/dates';
import { averageWeight, gainRateBand } from '../../domain/body';
import { describeRateBand } from '../../domain/goals';
import { calorieChange, carbsFor } from '../actions';
import { hasStarted, intake, monthsTraining, programmeWeek } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { fixed, signed } from '../../util/format';

/** Weekly gain over the bulk window, from two 7-day averages. */
function bulkRate(ctx: PlanContext): { now: number; before: number; rate: number } | null {
  const weeks = ctx.thresholds.bulkWindowWeeks;
  const recent = ctx.weights.filter((w) => w.date >= addDays(ctx.today, -21)).length;
  if (recent < ctx.thresholds.minWeighIns) return null;
  const now = averageWeight(ctx.weights, ctx.today);
  const before = averageWeight(ctx.weights, addDays(ctx.today, -7 * weeks));
  if (now === null || before === null) return null;
  return { now, before, rate: (now - before) / weeks };
}

/** Replaces the general scale rule on this track: a three-week window and the plan's own limits. */
export class BulkRateRule implements Rule {
  readonly id = 'bulk-rate';

  evaluate(ctx: PlanContext): Advice[] {
    const t = ctx.thresholds;
    if (!hasStarted(ctx) || programmeWeek(ctx) < t.bulkWindowWeeks + 1) return [];
    const r = bulkRate(ctx);
    if (!r) return [];

    const months = monthsTraining(ctx);
    const band = gainRateBand(months);
    const [low, high] = band;
    // Early on the plan only worries above 0.3 kg; later phases have a tighter band, so the limit follows it.
    const fast = months < 6 ? t.bulkFastKg : Math.min(t.bulkFastKg, high + 0.1);
    const step = Math.max(ctx.targets.kcalStep, 150);
    const perWeek = `${signed(r.rate)} kg a week`;
    const trend = `Your 7-day average went from ${fixed(r.before)} to ${fixed(r.now)} kg over ${t.bulkWindowWeeks} weeks.`;
    const recheck = { recheckInDays: t.bulkWindowWeeks * 7 };

    if (r.rate < low) {
      if (intake(ctx)?.underEating) return []; // eat the target first: IntakeRule says so
      return [{
        id: 'kcal-up',
        severity: 'act',
        title: `Gaining ${perWeek}: under the plan`,
        body: `${trend} At this stage the plan expects ${describeRateBand(band)}. You are eating your target, so add ${step} kcal a day (about ${carbsFor(step)} g of carbs: one roti and a banana) and check again in ${t.bulkWindowWeeks} weeks.`,
        action: calorieChange(step, recheck),
      }];
    }
    if (r.rate > fast) {
      if (months < 2) {
        return [{
          id: 'scale-ok',
          severity: 'good',
          title: `Gaining ${perWeek}: normal for now`,
          body: `${trend} Fast gain in the first two months is mostly water and stored carbohydrate from eating more. Change nothing until month 2.`,
        }];
      }
      return [{
        id: 'kcal-down',
        severity: 'watch',
        title: `Gaining ${perWeek}: faster than the plan`,
        body: `${trend} Above ${fixed(fast, 2)} kg a week the extra is probably fat. Remove ${step} kcal a day and check again in ${t.bulkWindowWeeks} weeks.`,
        action: calorieChange(-step, recheck),
      }];
    }
    return [{
      id: 'scale-ok',
      severity: 'good',
      title: `Gaining ${perWeek}: on plan`,
      body: Number(r.rate.toFixed(2)) > high
        ? `${trend} The plan aims for ${describeRateBand(band)} at this stage. This is a little faster than that, but the plan only trims food above ${fixed(fast, 2)} kg a week, so change nothing.`
        : `${trend} The plan aims for ${describeRateBand(band)} at this stage, and this is inside that range. Change nothing.`,
    }];
  }
}

/** A heavier body burns more, so the plan adds food once for every 5 kg gained. */
export class WeightMilestoneRule implements Rule {
  readonly id = 'bulk-milestone';

  evaluate(ctx: PlanContext): Advice[] {
    if (!hasStarted(ctx) || ctx.startWeightKg === null) return [];
    const now = averageWeight(ctx.weights, ctx.today);
    if (now === null) return [];
    const every = ctx.thresholds.bulkMilestoneKg;
    const steps = Math.floor((now - ctx.startWeightKg + 1e-9) / every);
    if (steps < 1) return [];
    const kcal = Math.max(ctx.targets.kcalStep, 150);
    return [{
      // One id per milestone: applying it retires that milestone for good, and the next one has its own id.
      id: `bulk-${steps * every}kg`,
      severity: 'act',
      title: `${steps * every} kg up since you started`,
      body: `Your 7-day average is ${fixed(now)} kg, from ${fixed(ctx.startWeightKg)} kg at the start. A heavier body burns more, so the plan adds ${kcal} kcal a day for every ${every} kg gained.`,
      action: calorieChange(kcal, { once: true }),
    }];
  }
}

/** Eating the target for weeks with no gain at all is unusual: the plan says to rule out a medical cause. */
export class DoctorCheckRule implements Rule {
  readonly id = 'doctor-check';

  evaluate(ctx: PlanContext): Advice[] {
    const weeks = ctx.thresholds.noGainWeeks;
    if (!hasStarted(ctx) || programmeWeek(ctx) <= weeks) return [];
    const eating = intake(ctx);
    if (!eating || eating.underEating) return [];
    const now = averageWeight(ctx.weights, ctx.today);
    const before = averageWeight(ctx.weights, addDays(ctx.today, -7 * weeks));
    if (now === null || before === null || now - before >= 0.5) return [];
    return [{
      id: 'doctor-check',
      severity: 'watch',
      title: `No gain in ${weeks} weeks on target food`,
      body: `Your 7-day average moved ${signed(now - before, 1)} kg in ${weeks} weeks while your food log shows you eating your target. The plan's advice here is a check-up: ask your doctor for basic blood tests such as thyroid, vitamin D, B12 and blood sugar. It is usually nothing, but it is worth ruling out.`,
    }];
  }
}
