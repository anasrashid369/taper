import { addDays, averageWeight, diffDays, type DayKey, type WeightLog } from '@taper/core';
import { trueMinus } from '@/lib/advice-text';

/** One weigh-in and the 7-day average that ends on its day. */
export interface WeightPoint {
  date: DayKey;
  kg: number;
  avg: number;
  /** A week of data lies behind this average. Earlier ones cover fewer days, so they lag. */
  full: boolean;
}

export type RangeKey = '4w' | '8w' | 'all';
export const RANGES: readonly { key: RangeKey; label: string; name: string; days: number }[] = [
  { key: '4w', label: '4W', name: 'Last 4 weeks', days: 28 },
  { key: '8w', label: '8W', name: 'Last 8 weeks', days: 56 },
  { key: 'all', label: 'All', name: 'All weigh-ins', days: Infinity },
];

/** Every weigh-in in date order, each with its 7-day average (the number the coaching rules use). */
export function weightSeries(weights: readonly WeightLog[]): WeightPoint[] {
  const sorted = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const start = sorted[0]?.date;
  return sorted.map((w) => ({ date: w.date, kg: w.kg, avg: averageWeight(weights, w.date) ?? w.kg, full: !!start && diffDays(w.date, start) >= 6 }));
}

/** Ranges worth offering: a window only when there is more data than it shows, and always "All". */
export function rangesFor(points: readonly WeightPoint[]): typeof RANGES {
  if (points.length < 2) return RANGES.filter((r) => r.key === 'all');
  const span = diffDays(points.at(-1)!.date, points[0]!.date) + 1;
  return RANGES.filter((r) => r.key === 'all' || r.days < span);
}

export function pointsIn(points: readonly WeightPoint[], range: RangeKey): WeightPoint[] {
  const r = RANGES.find((x) => x.key === range)!;
  if (!points.length || !Number.isFinite(r.days)) return [...points];
  const from = addDays(points.at(-1)!.date, -(r.days - 1));
  return points.filter((p) => p.date >= from);
}

/**
 * Change of the 7-day average across the points, and the same as a weekly rate. It starts from the
 * first average with a full week behind it, so the first days of data do not skew the rate.
 */
export function summary(points: readonly WeightPoint[]): { now: number; change: number; perWeek: number; days: number } | null {
  if (points.length < 2) return null;
  const first = points.find((p) => p.full) ?? points[0]!;
  const last = points.at(-1)!;
  const days = diffDays(last.date, first.date);
  if (days < 1) return null;
  const change = last.avg - first.avg;
  return { now: last.avg, change, perWeek: (change / days) * 7, days };
}

/** "+0.4", "−0.2", "0.0": a sign only when the number, as shown, is not zero. */
export function signed(n: number, digits = 1): string {
  const shown = n.toFixed(digits);
  if (Number(shown) === 0) return (0).toFixed(digits);
  return trueMinus(n > 0 ? `+${shown}` : shown);
}

export const dayLabel = (d: DayKey, withWeekday = false) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { ...(withWeekday ? { weekday: 'short' } : {}), day: 'numeric', month: 'short', timeZone: 'UTC' });
