import { gainRateBand } from './body';
import type { Macros } from './types';

export const GOALS = ['muscle', 'lean-bulk', 'fat-loss', 'strength', 'fitness'] as const;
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
  'lean-bulk': {
    id: 'lean-bulk',
    label: 'Skinny to muscular',
    blurb: 'For naturally thin lifters: a lean bulk spread over six meals, three training phases and a monthly tape check.',
    kcalOffset: 300,
    proteinPerKg: 2.2,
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

/** Below this BMI the app suggests the skinny-to-muscular track. */
export const UNDERWEIGHT_BMI = 18.5;

export const bmi = (weightKg: number, heightCm: number): number => weightKg / (heightCm / 100) ** 2;

/** True when the lean-bulk track fits better than the goal someone picked. */
export const suggestsLeanBulk = (goal: Goal, weightKg: number, heightCm: number): boolean =>
  goal !== 'lean-bulk' && GOAL_INFO[goal].direction >= 0 && bmi(weightKg, heightCm) < UNDERWEIGHT_BMI;

/** Fat in one meal that most people with a sensitive stomach handle well. Used by the low-fat meals preference. */
export const FAT_PER_MEAL_CAP_G = 20;

export interface TargetOptions {
  /** Lighter meals: fat at 20% of calories instead of 25%, with the rest from carbohydrate. */
  lowFatMeals?: boolean;
}

/** Activity factor for three to five training sessions a week. */
export const TRAINING_ACTIVITY = 1.55;

/** Maintenance kcal: Mifflin-St Jeor resting energy times an activity factor. */
export function maintenanceKcal(b: BodyStats, activity = TRAINING_ACTIVITY): number {
  const bmr = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === 'male' ? 5 : -161);
  return bmr * activity;
}

/** Starting daily targets for a goal. The plan rules adjust kcal from weigh-ins after that. */
export function targetsFor(goal: Goal, b: BodyStats, options: TargetOptions = {}): Macros {
  const g = GOAL_INFO[goal];
  const kcal = Math.max(b.sex === 'male' ? 1500 : 1200, Math.round((maintenanceKcal(b) + g.kcalOffset) / 50) * 50);
  const protein = Math.min(220, Math.round(b.weightKg * g.proteinPerKg));
  return { kcal, protein, ...fatAndCarbs(kcal, protein, b.weightKg, options) };
}

/** Splits what protein leaves of the calories: fat first (at least 0.8 g/kg), carbohydrate gets the rest. */
export function fatAndCarbs(kcal: number, protein: number, weightKg: number, options: TargetOptions = {}): { fat: number; carbs: number } {
  const fatShare = options.lowFatMeals ? 0.2 : 0.25;
  const fat = Math.round(Math.max(0.8 * weightKg, (kcal * fatShare) / 9));
  return { fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)) };
}

/** "0.10-0.15 kg a week" or "a loss of 0.40-0.80 kg a week". */
export function describeRateBand([low, high]: readonly [number, number]): string {
  const f = (n: number) => Math.abs(n).toFixed(2);
  if (high <= 0) return `a loss of ${f(high)}-${f(low)} kg a week`;
  if (low < 0) return `within ${f(high)} kg a week either way`;
  return `${f(low)}-${f(high)} kg a week`;
}
