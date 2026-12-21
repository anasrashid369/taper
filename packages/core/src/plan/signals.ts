/** Shared readings over the logs. Rules call these instead of each other, so no rule depends on another's order. */
import { addDays, diffDays, mondayOf, monthsBetween, type DayKey } from '../domain/dates';
import { oneRepMaxSeries, sessionsInWeek } from '../domain/training';
import type { PlanContext } from './types';

export const hasStarted = (ctx: PlanContext): boolean => ctx.startDate !== null && ctx.today >= ctx.startDate;

/** 1-based programme week, 0 before the start. */
export function programmeWeek(ctx: PlanContext): number {
  if (!hasStarted(ctx) || !ctx.startDate) return 0;
  return Math.floor(diffDays(ctx.today, ctx.startDate) / 7) + 1;
}

export function monthsTraining(ctx: PlanContext): number {
  return hasStarted(ctx) && ctx.startDate ? monthsBetween(ctx.startDate, ctx.today) : 0;
}

export const lastFullWeek = (ctx: PlanContext): DayKey => addDays(mondayOf(ctx.today), -7);

export function isDeloadActive(ctx: PlanContext): boolean {
  return !!ctx.deload && ctx.today >= ctx.deload.from && ctx.today <= ctx.deload.to;
}

export interface IntakeSummary {
  days: number;
  avgKcal: number;
  avgProtein: number;
  underEating: boolean;
}

/** Average intake over the last seven logged days (today excluded: it is not finished). */
export function intake(ctx: PlanContext): IntakeSummary | null {
  const from = addDays(ctx.today, -7);
  const days = ctx.foodDays.filter((d) => d.date >= from && d.date < ctx.today && d.totals.kcal > ctx.thresholds.minLoggedKcal);
  if (days.length < ctx.thresholds.minLoggedFoodDays) return null;
  const avgKcal = days.reduce((a, d) => a + d.totals.kcal, 0) / days.length;
  const avgProtein = days.reduce((a, d) => a + d.totals.protein, 0) / days.length;
  return { days: days.length, avgKcal, avgProtein, underEating: avgKcal < ctx.targets.kcal * ctx.thresholds.underEatingRatio };
}

export interface Stall {
  exerciseId: string;
  priorBest: number;
  recentBest: number;
}

/** A lift has stalled when its best of the last N sessions is no better than the best of the N before. */
export function stalledLifts(ctx: PlanContext): Stall[] {
  const n = ctx.thresholds.stallWindow;
  return ctx.keyLifts.flatMap((id) => {
    const series = oneRepMaxSeries(ctx.sessions, id).map((p) => p.e1rm);
    if (series.length < n * 2) return [];
    const recentBest = Math.max(...series.slice(-n));
    const priorBest = Math.max(...series.slice(-n * 2, -n));
    return recentBest <= priorBest + 0.01 ? [{ exerciseId: id, priorBest, recentBest }] : [];
  });
}

/** Consecutive full weeks (ending last week) with real training in them. */
export function trainingWeekStreak(ctx: PlanContext, cap = 12): number {
  if (!ctx.startDate) return 0;
  let streak = 0;
  let monday = lastFullWeek(ctx);
  while (streak < cap && monday >= mondayOf(ctx.startDate) && sessionsInWeek(ctx.sessions, monday).length >= ctx.thresholds.minSessionsForTrainingWeek) {
    streak++;
    monday = addDays(monday, -7);
  }
  return streak;
}

export const exerciseName = (ctx: PlanContext, id: string): string => ctx.catalogue.get(id)?.name ?? id;
