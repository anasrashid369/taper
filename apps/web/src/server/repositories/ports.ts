/** Storage contracts. Services depend on these, never on Drizzle, so storage can be swapped or faked. */
import type { DayKey, FoodDay, Goal, Measurement, Sex, FormSetSummary, PlanThresholds, PostureCheck, Session, SleepLog, WeightLog } from '@taper/core';

export interface Profile {
  userId: string;
  goal: Goal;
  sex: Sex | null;
  birthYear: number | null;
  heightCm: number | null;
  lowFatMeals: boolean;
  startWeightKg: number | null;
  goalWeightKg: number | null;
  startDate: DayKey | null;
  programOverride: number | null;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  kcalStep: number;
  thresholds: Partial<PlanThresholds>;
  deload: { from: DayKey; to: DayKey } | null;
  snoozed: Record<string, DayKey>;
  timezone: string;
  onboarded: boolean;
}

export type ProfilePatch = Partial<Omit<Profile, 'userId'>>;

export interface ProfileRepository {
  get(userId: string): Promise<Profile>;
  update(userId: string, patch: ProfilePatch): Promise<Profile>;
  /**
   * Inside a transaction, holds the profile row until it commits, so two plan changes made at
   * the same moment run one after the other instead of both reading the old state.
   */
  lock(userId: string): Promise<void>;
  /** Atomically marks the profile onboarded. True only for the one caller that flipped it. */
  claimOnboarding(userId: string): Promise<boolean>;
}

export interface BodyRepository {
  weights(userId: string, from?: DayKey): Promise<WeightLog[]>;
  logWeight(userId: string, date: DayKey, kg: number): Promise<void>;
  /** Many weigh-ins in one statement (imports, demo data). Same-day entries replace earlier ones. */
  logWeights(userId: string, logs: readonly WeightLog[]): Promise<void>;
  deleteWeight(userId: string, date: DayKey): Promise<void>;
  sleep(userId: string, from: DayKey): Promise<SleepLog[]>;
  logSleep(userId: string, date: DayKey, hours: number): Promise<void>;
  /** Tape checks, oldest first. */
  measurements(userId: string): Promise<Measurement[]>;
  /** Saves a check; a second one on the same day replaces the first. */
  logMeasurement(userId: string, m: Measurement): Promise<void>;
}

export interface NewFoodEntry {
  date: DayKey;
  slot: string;
  name: string;
  foodId: string | null;
  amount: number;
  unit: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  source: 'library' | 'custom' | 'photo';
  detection?: { label: string; confidence: number; model: string } | null;
}

export interface FoodEntry extends NewFoodEntry {
  id: string;
}

export interface FoodRepository {
  entries(userId: string, date: DayKey): Promise<FoodEntry[]>;
  add(userId: string, entry: NewFoodEntry): Promise<FoodEntry>;
  /** Many entries in one statement (imports, demo data). */
  addMany(userId: string, entries: readonly NewFoodEntry[]): Promise<void>;
  remove(userId: string, id: string): Promise<void>;
  /** Daily totals for each day with entries in [from, to]. */
  dailyTotals(userId: string, from: DayKey, to: DayKey): Promise<FoodDay[]>;
}

export interface WorkoutSetInput {
  exerciseId: string;
  position: number;
  setIndex: number;
  weightKg: number;
  reps: number;
  done: boolean;
}

export interface Workout {
  id: string;
  date: DayKey;
  title: string;
  programId: number | null;
  dayId: string | null;
  startedAt: Date;
  endedAt: Date | null;
  sets: WorkoutSetInput[];
}

export interface WorkoutRepository {
  start(userId: string, w: { date: DayKey; title: string; programId: number | null; dayId: string | null }): Promise<Workout>;
  get(userId: string, id: string): Promise<Workout | null>;
  saveSet(userId: string, workoutId: string, set: WorkoutSetInput): Promise<void>;
  /** Upserts many sets in one statement (logging a whole exercise, imports, demo data). */
  saveSets(userId: string, workoutId: string, sets: readonly WorkoutSetInput[]): Promise<void>;
  finish(userId: string, id: string): Promise<void>;
  /** Finished workouts with their sets, in two statements (imports, demo data). */
  importFinished(userId: string, workouts: ReadonlyArray<{ date: DayKey; title: string; programId: number | null; dayId: string | null; sets: readonly WorkoutSetInput[] }>): Promise<void>;
  remove(userId: string, id: string): Promise<void>;
  recent(userId: string, limit: number): Promise<Workout[]>;
  /** Finished workouts as plan-engine sessions. */
  sessions(userId: string, from?: DayKey): Promise<Session[]>;
  /** Latest finished sets per exercise, for load suggestions. */
  lastSets(userId: string, exerciseIds: readonly string[]): Promise<Map<string, WorkoutSetInput[]>>;
}

export interface NewFormSet {
  date: DayKey;
  exerciseId: string;
  reps: number;
  score: number;
  repResults: unknown[];
  topFault: { id: string; message: string } | null;
  track: string | null;
  fps: number | null;
}

export interface StoredFormSet extends NewFormSet {
  id: string;
  createdAt: Date;
}

export interface NewPostureCheck {
  date: DayKey;
  view: 'front' | 'side';
  forwardHeadDeg: number | null;
  shoulderHipRatio: number | null;
  metrics: Record<string, number>;
  landmarks: number[] | null;
}

export interface CoachRepository {
  addFormSet(userId: string, s: NewFormSet): Promise<string>;
  formSet(userId: string, id: string): Promise<StoredFormSet | null>;
  formSets(userId: string, from: DayKey): Promise<FormSetSummary[]>;
  recentFormSets(userId: string, limit: number): Promise<Array<Omit<StoredFormSet, 'track'>>>;
  addPosture(userId: string, p: NewPostureCheck): Promise<string>;
  posture(userId: string): Promise<Array<PostureCheck & { id: string; metrics: Record<string, number> }>>;
  /** Adds a line to the plan history and returns its id, so Undo can take it out again. */
  log(userId: string, date: DayKey, text: string): Promise<string>;
  removeLog(userId: string, id: string): Promise<void>;
  history(userId: string, limit: number): Promise<Array<{ date: DayKey; text: string }>>;
}

export interface Repositories {
  profiles: ProfileRepository;
  body: BodyRepository;
  food: FoodRepository;
  workouts: WorkoutRepository;
  coach: CoachRepository;
}
