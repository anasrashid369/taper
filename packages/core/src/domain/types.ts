import type { DayKey } from './dates';

export type MuscleGroup =
  | 'lats' | 'side' | 'chest' | 'back' | 'biceps' | 'triceps' | 'abs'
  | 'quads' | 'hams' | 'glutes' | 'calves' | 'front' | 'rear' | 'traps' | 'forearms';

export interface ExerciseInfo {
  id: string;
  name: string;
  group: MuscleGroup;
  /** Smallest sensible load jump in kg. */
  step: number;
  /** Timed holds (plank) are logged in seconds instead of reps. */
  timed?: boolean;
  /** 'assist' = machine assistance (less is harder); 'added' = weight added to body weight. */
  bodyweight?: 'assist' | 'added';
}

export interface SetLog {
  weightKg: number;
  reps: number;
  done: boolean;
}

export interface ExerciseEntry {
  exerciseId: string;
  sets: SetLog[];
}

export interface Session {
  date: DayKey;
  entries: ExerciseEntry[];
}

export interface WeightLog {
  date: DayKey;
  kg: number;
}

export interface Macros {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface FoodDay {
  date: DayKey;
  totals: Macros;
}

export interface SleepLog {
  date: DayKey;
  hours: number;
}

export interface FormSetSummary {
  date: DayKey;
  exerciseId: string;
  score: number; // 0..100
  reps: number;
  /** The fault flagged most often in this set, if any. */
  topFault?: { id: string; message: string };
}

export interface PostureCheck {
  date: DayKey;
  view: 'front' | 'side';
  /** Degrees the ear sits ahead of the shoulder; lower is better. */
  forwardHeadDeg?: number;
  /** Shoulder width / hip width, as seen by the camera; higher is a stronger V-taper. */
  shoulderHipRatio?: number;
}

export interface Targets extends Macros {
  /** kcal added or removed by one adjustment. */
  kcalStep: number;
}

export interface Deload {
  from: DayKey;
  to: DayKey;
}
