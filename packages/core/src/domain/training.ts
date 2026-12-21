import { addDays, type DayKey } from './dates';
import type { ExerciseEntry, ExerciseInfo, MuscleGroup, Session, SetLog } from './types';

export const doneSets = (entry: ExerciseEntry): SetLog[] => entry.sets.filter((s) => s.done && s.reps > 0);

/** Epley estimate of a one-rep max. Returns 0 above 12 reps, where the formula stops being useful. */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (!(weightKg > 0) || !(reps > 0) || reps > 12) return 0;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

/** Best estimated max per session for one exercise, oldest first. */
export function oneRepMaxSeries(sessions: readonly Session[], exerciseId: string): Array<{ date: DayKey; e1rm: number }> {
  return [...sessions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((s) => {
      const best = Math.max(
        0,
        ...s.entries.filter((e) => e.exerciseId === exerciseId).flatMap(doneSets).map((t) => estimateOneRepMax(t.weightKg, t.reps)),
      );
      return best > 0 ? [{ date: s.date, e1rm: best }] : [];
    });
}

export function sessionsInWeek(sessions: readonly Session[], monday: DayKey): Session[] {
  const sunday = addDays(monday, 6);
  return sessions.filter((s) => s.date >= monday && s.date <= sunday);
}

export function weeklySetsByMuscle(
  sessions: readonly Session[],
  monday: DayKey,
  catalogue: ReadonlyMap<string, ExerciseInfo>,
): Partial<Record<MuscleGroup, number>> {
  const out: Partial<Record<MuscleGroup, number>> = {};
  for (const s of sessionsInWeek(sessions, monday)) {
    for (const e of s.entries) {
      const info = catalogue.get(e.exerciseId);
      if (!info) continue;
      out[info.group] = (out[info.group] ?? 0) + doneSets(e).length;
    }
  }
  return out;
}

export interface LoadSuggestion {
  /** Load to use next time, or null for timed holds. */
  nextWeightKg: number | null;
  /** True when the lifter earned a load increase. */
  progress: boolean;
  tip: string;
}

/**
 * Double progression: stay at a weight until every set reaches the top of the rep range, then add one step.
 * For assisted machines "progress" means less assistance.
 */
export function suggestNextLoad(info: ExerciseInfo, lastSets: readonly SetLog[], repRange: readonly [number, number]): LoadSuggestion | null {
  const sets = lastSets.filter((s) => s.done && s.reps > 0);
  if (!sets.length) return null;
  const [, top] = repRange;
  const topWeight = Math.max(...sets.map((s) => s.weightKg || 0));
  const allAtTop = sets.length >= 2 && sets.every((s) => s.reps >= top);

  if (info.timed) {
    return { nextWeightKg: null, progress: allAtTop, tip: allAtTop ? 'You hit the top. Add 5 seconds.' : `Aim for ${top} seconds on every set.` };
  }
  if (info.bodyweight === 'assist') {
    const lighter = Math.max(0, topWeight - 5);
    return allAtTop
      ? { nextWeightKg: lighter, progress: true, tip: `You hit ${top} reps on every set. Reduce assistance to ${fmt(lighter)} kg.` }
      : { nextWeightKg: topWeight, progress: false, tip: `Aim for ${top} reps on every set, then reduce assistance.` };
  }
  return allAtTop
    ? { nextWeightKg: topWeight + info.step, progress: true, tip: `You hit ${top} reps on every set. Try ${fmt(topWeight + info.step)} kg.` }
    : { nextWeightKg: topWeight, progress: false, tip: `Aim for ${top} reps on every set, then add ${fmt(info.step)} kg.` };
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
