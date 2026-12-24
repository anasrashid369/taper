import { diffDays } from '../../domain/dates';
import { GOAL_INFO } from '../../domain/goals';
import { latestMeasurement, MEASURE_EVERY_DAYS, measurementChange } from '../../domain/measurements';
import { calorieChange } from '../actions';
import { hasStarted } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { shortDate, signedChange } from '../../util/format';

const cm = (n: number) => `${signedChange(n, 1)} cm`;

/**
 * The tape tells muscle from fat when the scale cannot: on a gain, a waist that grows faster than
 * the chest and arms means too much food. Optionally reminds the user that a monthly check is due.
 */
export class MeasurementRule implements Rule {
  readonly id = 'measurements';

  constructor(private readonly options: { remind: boolean; trimKcal: number } = { remind: false, trimKcal: 200 }) {}

  evaluate(ctx: PlanContext): Advice[] {
    if (!hasStarted(ctx)) return [];
    const out: Advice[] = [];
    const last = latestMeasurement(ctx.measurements);
    const sinceLast = last ? diffDays(ctx.today, last.date) : null;

    if (this.options.remind && (sinceLast === null || sinceLast >= MEASURE_EVERY_DAYS)) {
      out.push({
        id: 'measure-due',
        severity: 'watch',
        title: last ? 'Your monthly tape check is due' : 'Take your first tape measurements',
        body: last
          ? `The last check was on ${shortDate(last.date)}, ${sinceLast} days ago. Measure waist, chest, upper arm, shoulders and neck at the same spots, before breakfast.`
          : 'Waist, chest, upper arm, shoulders and neck, once a month. The tape shows whether new weight is muscle or fat long before a mirror does.',
        action: { label: 'Add measurements', action: { type: 'navigate', to: 'measure' } },
      });
    }

    const change = measurementChange(ctx.measurements);
    // Only fresh comparisons: an old one has already been acted on, or the user chose not to.
    if (!change || GOAL_INFO[ctx.goal].direction <= 0 || diffDays(ctx.today, change.to.date) > 14) return out;
    const { waist, chest, arm } = change.delta;
    if (waist === undefined || chest === undefined || arm === undefined) return out;
    const summary = `Over ${change.days} days: waist ${cm(waist)}, chest ${cm(chest)}, upper arm ${cm(arm)}.`;

    if (waist > ctx.thresholds.waistMarginCm && waist > chest && waist > arm) {
      const trim = this.options.trimKcal;
      out.push({
        id: 'waist-fast',
        severity: 'act',
        title: 'Your waist is growing faster than chest and arms',
        body: `${summary} That pattern means more of the new weight is fat than muscle. Cut ${trim} kcal a day and keep training as planned.`,
        action: calorieChange(-trim, { recheckInDays: MEASURE_EVERY_DAYS }),
      });
    } else if (chest > 0 || arm > 0) {
      out.push({
        id: 'tape-ok',
        severity: 'good',
        title: 'The tape says it is mostly muscle',
        body: `${summary} Chest and arms are keeping up with the waist. Change nothing.`,
      });
    }
    return out;
  }
}
