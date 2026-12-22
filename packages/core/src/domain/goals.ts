import { gainRateBand } from './body';
import type { Macros } from './types';

export const GOALS = ['muscle', 'fat-loss', 'strength', 'fitness'] as const;
export type Goal = (typeof GOALS)[number];
export type Sex = 'male' | 'female';

export const isGoal = (v: unknown): v is Goal => typeof v === 'string' && (GOALS as readonly string[]).includes(v);

export interface GoalInfo {
  id: Goal;
  label: string;
  blurb: string;
  /** Daily kcal over (or under) maintenance. */
  kcalOffset: number;
  proteinPerKg: number;
  /** +1 wants the scale up, -1 down, 0 steady. */
  direction: 1 | -1 | 0;
  /** Healthy weekly weight change in kg, low to high (negative is a loss). */
  rateBand(monthsTraining: number, weightKg: number): readonly [number, number];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const GOAL_INFO: Readonly<Record<Goal, GoalInfo>> = {
  muscle: {
    id: 'muscle',
    label: 'Build muscle',
    blurb: 'A small surplus and progressive training. The scale should creep up slowly.',
    kcalOffset: 300,
    proteinPerKg: 2,
    direction: 1,
    rateBand: (months) => gainRateBand(months),
  },
  'fat-loss': {
    id: 'fat-loss',
    label: 'Lose fat',
    blurb: 'A moderate deficit with high protein, so you keep the muscle you have.',
    kcalOffset: -450,
    proteinPerKg: 2.2,
    direction: -1,
    // 0.5-1% of body weight a week
    rateBand: (_, kg) => [round2(-kg * 0.01), round2(-kg * 0.005)],
  },
  strength: {
    id: 'strength',
    label: 'Get stronger',
    blurb: 'Eat around maintenance or a little over, and chase numbers on the main lifts.',
    kcalOffset: 150,
    proteinPerKg: 1.8,
    direction: 1,
    rateBand: () => [0, 0.15],
  },
  fitness: {
    id: 'fitness',
    label: 'Stay fit',
    blurb: 'Hold your weight, train consistently, sleep well and move better.',
    kcalOffset: 0,
    proteinPerKg: 1.6,
    direction: 0,
    rateBand: () => [-0.15, 0.15],
  },
};

export interface BodyStats {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
}

/** Activity factor for three to five training sessions a week. */
export const TRAINING_ACTIVITY = 1.55;

/** Maintenance kcal: Mifflin-St Jeor resting energy times an activity factor. */
export function maintenanceKcal(b: BodyStats, activity = TRAINING_ACTIVITY): number {
  const bmr = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === 'male' ? 5 : -161);
  return bmr * activity;
}

/** Starting daily targets for a goal. The plan rules adjust kcal from weigh-ins after that. */
export function targetsFor(goal: Goal, b: BodyStats): Macros {
  const g = GOAL_INFO[goal];
  const kcal = Math.max(b.sex === 'male' ? 1500 : 1200, Math.round((maintenanceKcal(b) + g.kcalOffset) / 50) * 50);
  const protein = Math.min(220, Math.round(b.weightKg * g.proteinPerKg));
  const fat = Math.round(Math.max(0.8 * b.weightKg, (kcal * 0.25) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}

/** "0.10-0.15 kg a week" or "a loss of 0.40-0.80 kg a week". */
export function describeRateBand([low, high]: readonly [number, number]): string {
  const f = (n: number) => Math.abs(n).toFixed(2);
  if (high <= 0) return `a loss of ${f(high)}-${f(low)} kg a week`;
  if (low < 0) return `within ${f(high)} kg a week either way`;
  return `${f(low)}-${f(high)} kg a week`;
}
