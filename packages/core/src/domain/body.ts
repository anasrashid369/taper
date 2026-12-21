import { addDays, type DayKey } from './dates';
import type { WeightLog } from './types';

/** Mean of the weigh-ins in the `days` days ending on `end`, or null if there are none. */
export function averageWeight(weights: readonly WeightLog[], end: DayKey, days = 7): number | null {
  const start = addDays(end, -(days - 1));
  const values = weights.filter((w) => w.date >= start && w.date <= end).map((w) => w.kg);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/** Healthy weekly gain band in kg for a natural lifter, by months of training. */
export function gainRateBand(monthsTraining: number): readonly [number, number] {
  if (monthsTraining < 6) return [0.15, 0.25];
  if (monthsTraining < 18) return [0.1, 0.15];
  return [0.05, 0.1];
}
