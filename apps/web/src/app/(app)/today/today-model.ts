/**
 * What the Today screen shows, worked out from the rules' output. Display only: nothing here
 * decides advice, it only splits, words and illustrates what the coaching rules already said.
 */
import { addDays, averageWeight, gainRateBand, GOAL_INFO, monthsTraining, type Advice, type DayKey, type PlanContext } from '@taper/core';

export interface ReviewSplit {
  /** Everything the user is asked to do or watch, most urgent first: the count in the header is its length. */
  actionable: Advice[];
  /** Advice that says things are going well, folded into one row. */
  onTrack: Advice[];
}

const ORDER = { act: 0, watch: 1, good: 2 } as const;

export function splitReview(advice: readonly Advice[]): ReviewSplit {
  const sorted = [...advice].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  return { actionable: sorted.filter((a) => a.severity !== 'good'), onTrack: sorted.filter((a) => a.severity === 'good') };
}

export function actCountLabel(n: number): string {
  if (n === 0) return 'Nothing to act on today.';
  return `${n} ${n === 1 ? 'thing' : 'things'} to act on.`;
}

import { trueMinus } from '@/lib/advice-text';

export { displayText } from '@/lib/advice-text';

export interface WeightEvidence {
  kind: 'weight';
  days: { date: DayKey; kg: number }[];
  /** 7-day average for each day that has one. */
  average: { date: DayKey; kg: number }[];
  /** The range the plan expects, drawn from the average the rule compared against. */
  band: { from: DayKey; to: DayKey; startKg: number; lowKg: number; highKg: number } | null;
  start: DayKey;
  end: DayKey;
  summary: string;
}

export interface BarEvidence {
  kind: 'bars';
  unit: string;
  bars: { date: DayKey; value: number | null }[];
  target: number;
  targetLabel: string;
  summary: string;
}

export type Evidence = WeightEvidence | BarEvidence;

const fmt = (n: number) => n.toFixed(1);

function weightEvidence(ctx: PlanContext, weeks: number, withBand: boolean): WeightEvidence | null {
  const end = ctx.today;
  const from = addDays(end, -weeks * 7);
  const start = addDays(from, -6);
  const days = ctx.weights.filter((w) => w.date >= start && w.date <= end).map((w) => ({ date: w.date, kg: w.kg }));
  if (days.length < 3) return null;
  const average: { date: DayKey; kg: number }[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const kg = averageWeight(ctx.weights, d);
    if (kg !== null) average.push({ date: d, kg: Math.round(kg * 100) / 100 });
  }
  const before = averageWeight(ctx.weights, from);
  const now = averageWeight(ctx.weights, end);
  let band: WeightEvidence['band'] = null;
  if (withBand && before !== null && now !== null) {
    const months = monthsTraining(ctx);
    const [low, high] = ctx.goal === 'lean-bulk' ? gainRateBand(months) : GOAL_INFO[ctx.goal].rateBand(months, now);
    band = { from, to: end, startKg: before, lowKg: before + low * weeks, highKg: before + high * weeks };
  }
  const parts = [now !== null && before !== null ? `7-day average ${fmt(before)} kg ${weeks} weeks ago, ${fmt(now)} kg now.` : `${days.length} weigh-ins.`];
  if (band) parts.push(`The plan's range for today is ${fmt(band.lowKg)} to ${fmt(band.highKg)} kg.`);
  return { kind: 'weight', days, average, band, start, end, summary: trueMinus(parts.join(' ')) };
}

function last7(ctx: PlanContext, includeToday: boolean): DayKey[] {
  const last = includeToday ? ctx.today : addDays(ctx.today, -1);
  return Array.from({ length: 7 }, (_, i) => addDays(last, i - 6));
}

/** The numbers behind a piece of advice, as the rule saw them; null when the text already says it all. */
export function evidenceFor(advice: Advice, ctx: PlanContext): Evidence | null {
  const id = advice.id;
  if (id === 'kcal-up' || id === 'kcal-down' || id === 'scale-ok') {
    return weightEvidence(ctx, ctx.goal === 'lean-bulk' ? ctx.thresholds.bulkWindowWeeks : 2, true);
  }
  if (id === 'doctor-check') return weightEvidence(ctx, ctx.thresholds.noGainWeeks, true);
  if (/^bulk-\d+kg$/.test(id)) return weightEvidence(ctx, 4, false);
  if (id === 'eat' || id === 'protein') {
    const kcal = id === 'eat';
    const bars = last7(ctx, false).map((date) => {
      const day = ctx.foodDays.find((d) => d.date === date && d.totals.kcal > ctx.thresholds.minLoggedKcal);
      return { date, value: day ? Math.round(kcal ? day.totals.kcal : day.totals.protein) : null };
    });
    const target = kcal ? ctx.targets.kcal : ctx.targets.protein;
    const unit = kcal ? 'kcal' : 'g';
    const logged = bars.filter((b) => b.value !== null);
    return {
      kind: 'bars', unit, bars, target,
      targetLabel: `Target ${target.toLocaleString('en-US')} ${unit}`,
      summary: `${kcal ? 'Calories' : 'Protein'} on the last seven days: ${logged.map((b) => `${b.value!.toLocaleString('en-US')} ${unit}`).join(', ') || 'none logged'}. Target ${target.toLocaleString('en-US')} ${unit}.`,
    };
  }
  if (id === 'sleep') {
    const bars = last7(ctx, true).map((date) => {
      const s = ctx.sleep.find((x) => x.date === date && x.hours > 0);
      return { date, value: s ? s.hours : null };
    });
    const target = ctx.thresholds.minSleepHours;
    return {
      kind: 'bars', unit: 'h', bars, target,
      targetLabel: `Aim for ${target} h`,
      summary: `Sleep on the last seven nights: ${bars.filter((b) => b.value !== null).map((b) => `${b.value} h`).join(', ')}. The plan aims for ${target} hours.`,
    };
  }
  return null;
}
