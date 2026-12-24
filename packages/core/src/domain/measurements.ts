import { diffDays, type DayKey } from './dates';

export const MEASUREMENT_SITES = ['waist', 'chest', 'arm', 'shoulders', 'neck'] as const;
export type MeasurementSite = (typeof MEASUREMENT_SITES)[number];

/** One tape check. Any site can be missing: people often skip one. Centimetres. */
export interface Measurement {
  date: DayKey;
  cm: Partial<Record<MeasurementSite, number>>;
}

export const SITE_INFO: Readonly<Record<MeasurementSite, { label: string; how: string }>> = {
  waist: { label: 'Waist', how: 'At the navel, relaxed, after breathing out.' },
  chest: { label: 'Chest', how: 'Around the nipples, arms down, tape level across the back.' },
  arm: { label: 'Upper arm', how: 'Around the biceps at its widest, arm flexed.' },
  shoulders: { label: 'Shoulders', how: 'Around both shoulders at their widest, arms down.' },
  neck: { label: 'Neck', how: "Just below the Adam's apple, looking straight ahead." },
};

/** Days between tape checks in the plan. */
export const MEASURE_EVERY_DAYS = 28;

/** Minimum gap for a fair comparison: closer checks are mostly tape noise. */
export const MIN_COMPARE_DAYS = 21;

export interface MeasurementChange {
  from: Measurement;
  to: Measurement;
  days: number;
  /** cm gained per site, only where both checks have a value. */
  delta: Partial<Record<MeasurementSite, number>>;
}

const byDate = (list: readonly Measurement[]) => [...list].sort((a, b) => a.date.localeCompare(b.date));

export const latestMeasurement = (list: readonly Measurement[]): Measurement | null => byDate(list).at(-1) ?? null;

/** Latest check against the most recent one at least `minDays` before it, or null if there is none yet. */
export function measurementChange(list: readonly Measurement[], minDays = MIN_COMPARE_DAYS): MeasurementChange | null {
  const sorted = byDate(list);
  const to = sorted.at(-1);
  if (!to) return null;
  const from = sorted.filter((m) => diffDays(to.date, m.date) >= minDays).at(-1);
  if (!from) return null;
  const delta: MeasurementChange['delta'] = {};
  for (const site of MEASUREMENT_SITES) {
    const a = from.cm[site];
    const b = to.cm[site];
    if (a !== undefined && b !== undefined) delta[site] = Math.round((b - a) * 10) / 10;
  }
  return { from, to, days: diffDays(to.date, from.date), delta };
}
