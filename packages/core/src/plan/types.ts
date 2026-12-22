import type { DayKey } from '../domain/dates';
import type { Goal } from '../domain/goals';
import type {
  Deload, ExerciseInfo, FoodDay, FormSetSummary, MuscleGroup, PostureCheck, Session, SleepLog, Targets, WeightLog,
} from '../domain/types';

export type Severity = 'act' | 'watch' | 'good';

/** Something the user can do with one tap. The app decides how to carry it out. */
export type PlanAction =
  | { type: 'adjustCalories'; deltaKcal: number; deltaCarbsG: number }
  | { type: 'startDeload'; days: number }
  | { type: 'endDeload' }
  | { type: 'navigate'; to: 'food' | 'train' | 'coach' | 'posture' };

export interface Advice {
  /** Stable id: used for snoozing and analytics. */
  id: string;
  severity: Severity;
  title: string;
  /** Says what the rule saw, in numbers, and what to do. */
  body: string;
  action?: { label: string; action: PlanAction };
}

export interface SetTarget {
  group: MuscleGroup;
  label: string;
  low: number;
  high: number;
}

/** Every number the rules use. Defaults come from the plan; users can override any of them. */
export interface PlanThresholds {
  /** Under this share of the kcal target, the user is under-eating. */
  underEatingRatio: number;
  underProteinRatio: number;
  /** A food day counts as logged above this many kcal. */
  minLoggedKcal: number;
  minLoggedFoodDays: number;
  /** Weigh-ins needed in the last 21 days before judging the scale. */
  minWeighIns: number;
  /** Programme week from which the scale rule speaks. */
  scaleFromWeek: number;
  /** Tolerance under the band's low end before calling the scale flat (kg/week). */
  slowMargin: number;
  /** Tolerance over the band's high end before calling gain too fast (kg/week). */
  fastMargin: number;
  /** Sessions compared when looking for a stalled lift (best of the last N vs the N before). */
  stallWindow: number;
  /** Stalled main lifts that trigger a deload. */
  stallsForDeload: number;
  /** Straight training weeks that suggest a deload. */
  weeksBeforeDeload: number;
  deloadDays: number;
  minSessionsForTrainingWeek: number;
  minSleepHours: number;
  /** Volume below this share of the low set target is flagged. */
  lowVolumeRatio: number;
  /** Phase from which weekly volume is checked. */
  volumeFromPhase: number;
  /** Degrees of forward-head improvement worth celebrating. */
  postureGainDeg: number;
  /** Increase of the shoulder-to-hip ratio worth celebrating. */
  taperGain: number;
  /** Days a dismissed piece of advice stays quiet. */
  snoozeDays: number;
}

export interface PlanContext {
  today: DayKey;
  /** What the user is training for: sets the calorie direction and the healthy rate of weight change. */
  goal: Goal;
  /** First programme day; null if the user has not set one. */
  startDate: DayKey | null;
  /** 1, 2 or 3 as in the plan. */
  phase: number;
  plannedSessionsPerWeek: number;
  targets: Targets;
  sessions: readonly Session[];
  weights: readonly WeightLog[];
  foodDays: readonly FoodDay[];
  sleep: readonly SleepLog[];
  formSets: readonly FormSetSummary[];
  posture: readonly PostureCheck[];
  deload: Deload | null;
  catalogue: ReadonlyMap<string, ExerciseInfo>;
  keyLifts: readonly string[];
  /** Rep range per exercise in the current programme, for load progression. */
  repRanges: ReadonlyMap<string, readonly [number, number]>;
  setTargets: readonly SetTarget[];
  thresholds: PlanThresholds;
  /** advice id -> day until which it stays hidden */
  snoozed: Readonly<Record<string, DayKey>>;
}

/** One check over the user's logs. New checks are new classes: the engine never changes. */
export interface Rule {
  readonly id: string;
  evaluate(ctx: PlanContext): Advice[];
}
