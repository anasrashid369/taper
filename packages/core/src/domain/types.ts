import type { DayKey } from './dates';

export type MuscleGroup =
  | 'chest' | 'lats' | 'back' | 'rear' | 'press' | 'side' | 'biceps' | 'triceps'
  | 'quads' | 'hams' | 'calves' | 'glutes' | 'abs' | 'neck' | 'traps';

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

export type ExerciseKind = 'compound' | 'isolation' | 'core' | 'neck';

/** Full library entry: what the rules need plus the coaching text shown to the user. */
export interface Exercise extends ExerciseInfo {
  area: string;
  muscles: string;
  equipment: string;
  kind: ExerciseKind;
  alternatives: readonly string[];
  steps: readonly string[];
  cues: readonly string[];
  mistakes: readonly string[];
}

export interface ProgramExercise {
  exerciseId: string;
  sets: number;
  reps: readonly [number, number];
  note?: string;
}

export interface ProgramDay {
  title: string;
  focus: string;
  /** Adds the neck block at the end of the session. */
  neck: boolean;
  exercises: readonly ProgramExercise[];
}

export interface Program {
  id: number;
  name: string;
  /** [from, to) months of training this phase covers. */
  months: readonly [number, number];
  blurb: string;
  /** JS weekday (0 = Sunday) -> day id. */
  weekdays: Readonly<Record<string, string>>;
  days: Readonly<Record<string, ProgramDay>>;
  rules: readonly string[];
}

export interface Food {
  id: string;
  name: string;
  /** 'g' and 'ml' are per 100; anything else (roti, egg, bowl) is per piece. */
  unit: string;
  defaultAmount: number;
  per: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface MealSlot {
  id: string;
  name: string;
  time: string;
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
