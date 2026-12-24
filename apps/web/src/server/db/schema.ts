import { relations } from 'drizzle-orm';
import { boolean, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, real, smallint, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import type { Goal, MeasurementSite, PlanThresholds, Sex } from '@taper/core';

/* ---------- auth (shape required by Better Auth) ---------- */

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  /** Set by Better Auth's anonymous plugin for demo accounts. */
  isAnonymous: boolean('is_anonymous').default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
}, (t) => [index('session_user_idx').on(t.userId)]);

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (t) => [index('account_user_idx').on(t.userId)]);

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

/* ---------- app ---------- */

const owner = () => text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' });
const day = (name = 'date') => date(name, { mode: 'string' }).notNull();

/** One row per user: body stats, targets and plan state. */
export const profile = pgTable('profile', {
  userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  goal: text('goal').$type<Goal>().notNull().default('muscle'),
  sex: text('sex').$type<Sex>(),
  birthYear: smallint('birth_year'),
  heightCm: real('height_cm'),
  /** Lighter meals: fat at 20% of calories and at most about 20 g a meal. */
  lowFatMeals: boolean('low_fat_meals').notNull().default(false),
  startWeightKg: real('start_weight_kg'),
  goalWeightKg: real('goal_weight_kg'),
  startDate: date('start_date', { mode: 'string' }),
  /** null = follow the calendar; otherwise a fixed programme id. */
  programOverride: smallint('program_override'),
  kcal: integer('kcal').notNull().default(2800),
  protein: integer('protein').notNull().default(135),
  fat: integer('fat').notNull().default(80),
  carbs: integer('carbs').notNull().default(410),
  kcalStep: integer('kcal_step').notNull().default(150),
  thresholds: jsonb('thresholds').$type<Partial<PlanThresholds>>().notNull().default({}),
  deloadFrom: date('deload_from', { mode: 'string' }),
  deloadTo: date('deload_to', { mode: 'string' }),
  snoozed: jsonb('snoozed').$type<Record<string, string>>().notNull().default({}),
  /** IANA zone, so "today" is the user's today. */
  timezone: text('timezone').notNull().default('UTC'),
  onboardedAt: timestamp('onboarded_at'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const weightLog = pgTable('weight_log', {
  userId: owner(),
  date: day(),
  kg: real('kg').notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.date] })]);

/** Monthly tape check, one per day. Sites the user skipped are simply absent. */
export const measurement = pgTable('measurement', {
  userId: owner(),
  date: day(),
  cm: jsonb('cm').$type<Partial<Record<MeasurementSite, number>>>().notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.date] })]);

export const dailyLog = pgTable('daily_log', {
  userId: owner(),
  date: day(),
  sleepHours: real('sleep_hours'),
  waterMl: integer('water_ml'),
}, (t) => [primaryKey({ columns: [t.userId, t.date] })]);

export const foodEntry = pgTable('food_entry', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: owner(),
  date: day(),
  slot: text('slot').notNull(),
  name: text('name').notNull(),
  /** Library food id, or null for custom and photo entries. */
  foodId: text('food_id'),
  amount: real('amount').notNull(),
  unit: text('unit').notNull(),
  kcal: real('kcal').notNull(),
  protein: real('protein').notNull(),
  fat: real('fat').notNull(),
  carbs: real('carbs').notNull(),
  source: text('source', { enum: ['library', 'custom', 'photo'] }).notNull().default('library'),
  /** For photo entries: model label and confidence, for transparency. */
  detection: jsonb('detection').$type<{ label: string; confidence: number; model: string }>(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => [index('food_user_date_idx').on(t.userId, t.date)]);

export const workout = pgTable('workout', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: owner(),
  date: day(),
  programId: smallint('program_id'),
  dayId: text('day_id'),
  title: text('title').notNull(),
  startedAt: timestamp('started_at').notNull().defaultNow(),
  endedAt: timestamp('ended_at'),
}, (t) => [index('workout_user_date_idx').on(t.userId, t.date)]);

export const workoutSet = pgTable('workout_set', {
  id: uuid('id').primaryKey().defaultRandom(),
  workoutId: uuid('workout_id').notNull().references(() => workout.id, { onDelete: 'cascade' }),
  exerciseId: text('exercise_id').notNull(),
  position: smallint('position').notNull(),
  setIndex: smallint('set_index').notNull(),
  weightKg: doublePrecision('weight_kg').notNull().default(0),
  reps: smallint('reps').notNull().default(0),
  done: boolean('done').notNull().default(false),
}, (t) => [uniqueIndex('workout_set_slot_idx').on(t.workoutId, t.exerciseId, t.setIndex)]);

/** A set filmed by the Form Coach. The skeleton track is stored so it can be replayed. */
export const formSet = pgTable('form_set', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: owner(),
  date: day(),
  exerciseId: text('exercise_id').notNull(),
  reps: smallint('reps').notNull(),
  score: smallint('score').notNull(),
  /** Per-rep results: score, faults, timing. */
  repResults: jsonb('rep_results').$type<unknown[]>().notNull().default([]),
  topFaultId: text('top_fault_id'),
  topFaultMessage: text('top_fault_message'),
  /** Packed pose frames (base64 of quantised landmarks) for skeleton replay. */
  track: text('track'),
  fps: real('fps'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => [index('form_user_date_idx').on(t.userId, t.date)]);

export const postureCheck = pgTable('posture_check', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: owner(),
  date: day(),
  view: text('view', { enum: ['front', 'side'] }).notNull(),
  forwardHeadDeg: real('forward_head_deg'),
  shoulderHipRatio: real('shoulder_hip_ratio'),
  /** Other measurements (shoulder tilt, rounded shoulders, ...). */
  metrics: jsonb('metrics').$type<Record<string, number>>().notNull().default({}),
  landmarks: jsonb('landmarks').$type<number[]>(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => [index('posture_user_date_idx').on(t.userId, t.date)]);

/** Plain-language history of every automatic plan change. */
export const coachLog = pgTable('coach_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: owner(),
  date: day(),
  text: text('text').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => [index('coach_user_idx').on(t.userId)]);

export const workoutRelations = relations(workout, ({ many }) => ({ sets: many(workoutSet) }));
export const workoutSetRelations = relations(workoutSet, ({ one }) => ({ workout: one(workout, { fields: [workoutSet.workoutId], references: [workout.id] }) }));
