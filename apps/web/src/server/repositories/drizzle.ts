import { randomUUID } from 'node:crypto';
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import { isGoal, type DayKey, type FoodDay, type Measurement, type Session, type WeightLog } from '@taper/core';
import type { Database } from '../db/connect';
import * as t from '../db/schema';
import type {
  BodyRepository, CoachRepository, FoodEntry, FoodRepository, NewFoodEntry, Profile, ProfilePatch, ProfileRepository, Repositories,
  Workout, WorkoutRepository, WorkoutSetInput,
} from './ports';

type ProfileRow = typeof t.profile.$inferSelect;

function toProfile(r: ProfileRow): Profile {
  return {
    userId: r.userId, goal: isGoal(r.goal) ? r.goal : 'muscle', sex: r.sex, birthYear: r.birthYear, heightCm: r.heightCm, lowFatMeals: r.lowFatMeals, startWeightKg: r.startWeightKg, goalWeightKg: r.goalWeightKg, startDate: r.startDate,
    programOverride: r.programOverride, kcal: r.kcal, protein: r.protein, fat: r.fat, carbs: r.carbs, kcalStep: r.kcalStep,
    thresholds: r.thresholds, deload: r.deloadFrom && r.deloadTo ? { from: r.deloadFrom, to: r.deloadTo } : null,
    snoozed: r.snoozed, timezone: r.timezone, onboarded: r.onboardedAt !== null,
  };
}

class DrizzleProfiles implements ProfileRepository {
  constructor(private readonly db: Database) {}

  async get(userId: string): Promise<Profile> {
    // Read first: almost every request finds the row, and a read is far cheaper than an insert attempt.
    const existing = await this.db.query.profile.findFirst({ where: eq(t.profile.userId, userId) });
    if (existing) return toProfile(existing);
    const [row] = await this.db.insert(t.profile).values({ userId }).onConflictDoNothing().returning();
    if (row) return toProfile(row);
    const raced = await this.db.query.profile.findFirst({ where: eq(t.profile.userId, userId) });
    if (!raced) throw new Error(`No profile for ${userId}`);
    return toProfile(raced);
  }

  async lock(userId: string): Promise<void> {
    await this.get(userId); // the row must exist to be locked
    await this.db.select({ userId: t.profile.userId }).from(t.profile).where(eq(t.profile.userId, userId)).for('update');
  }

  async update(userId: string, p: ProfilePatch): Promise<Profile> {
    await this.get(userId);
    const { deload, onboarded, ...rest } = p;
    const values: Partial<typeof t.profile.$inferInsert> = { ...rest, updatedAt: new Date() };
    if (deload !== undefined) Object.assign(values, { deloadFrom: deload?.from ?? null, deloadTo: deload?.to ?? null });
    if (onboarded !== undefined) values.onboardedAt = onboarded ? new Date() : null;
    const [row] = await this.db.update(t.profile).set(values).where(eq(t.profile.userId, userId)).returning();
    return toProfile(row!);
  }

  async claimOnboarding(userId: string): Promise<boolean> {
    await this.get(userId);
    const rows = await this.db.update(t.profile).set({ onboardedAt: new Date() }).where(and(eq(t.profile.userId, userId), isNull(t.profile.onboardedAt))).returning({ id: t.profile.userId });
    return rows.length === 1;
  }
}

class DrizzleBody implements BodyRepository {
  constructor(private readonly db: Database) {}

  async weights(userId: string, from?: DayKey) {
    const where = from ? and(eq(t.weightLog.userId, userId), gte(t.weightLog.date, from)) : eq(t.weightLog.userId, userId);
    return (await this.db.select().from(t.weightLog).where(where).orderBy(asc(t.weightLog.date))).map((r) => ({ date: r.date, kg: r.kg }));
  }

  async logWeight(userId: string, date: DayKey, kg: number) {
    await this.db.insert(t.weightLog).values({ userId, date, kg }).onConflictDoUpdate({ target: [t.weightLog.userId, t.weightLog.date], set: { kg } });
  }

  async logWeights(userId: string, logs: readonly WeightLog[]) {
    if (!logs.length) return;
    const byDate = new Map(logs.map((l) => [l.date, l.kg])); // one row per day, or Postgres rejects the upsert
    await this.db
      .insert(t.weightLog)
      .values([...byDate].map(([date, kg]) => ({ userId, date, kg })))
      .onConflictDoUpdate({ target: [t.weightLog.userId, t.weightLog.date], set: { kg: sql`excluded.kg` } });
  }

  async deleteWeight(userId: string, date: DayKey) {
    await this.db.delete(t.weightLog).where(and(eq(t.weightLog.userId, userId), eq(t.weightLog.date, date)));
  }

  async sleep(userId: string, from: DayKey) {
    const rows = await this.db.select().from(t.dailyLog).where(and(eq(t.dailyLog.userId, userId), gte(t.dailyLog.date, from), isNotNull(t.dailyLog.sleepHours)));
    return rows.map((r) => ({ date: r.date, hours: r.sleepHours! }));
  }

  async logSleep(userId: string, date: DayKey, hours: number) {
    await this.db.insert(t.dailyLog).values({ userId, date, sleepHours: hours }).onConflictDoUpdate({ target: [t.dailyLog.userId, t.dailyLog.date], set: { sleepHours: hours } });
  }

  async measurements(userId: string) {
    const rows = await this.db.select().from(t.measurement).where(eq(t.measurement.userId, userId)).orderBy(asc(t.measurement.date));
    return rows.map((r) => ({ date: r.date, cm: r.cm }));
  }

  async logMeasurement(userId: string, m: Measurement) {
    await this.db.insert(t.measurement).values({ userId, date: m.date, cm: m.cm }).onConflictDoUpdate({ target: [t.measurement.userId, t.measurement.date], set: { cm: m.cm } });
  }
}

class DrizzleFood implements FoodRepository {
  constructor(private readonly db: Database) {}

  private static toEntry(r: typeof t.foodEntry.$inferSelect): FoodEntry {
    return {
      id: r.id, date: r.date, slot: r.slot, name: r.name, foodId: r.foodId, amount: r.amount, unit: r.unit,
      kcal: r.kcal, protein: r.protein, fat: r.fat, carbs: r.carbs, source: r.source, detection: r.detection,
    };
  }

  async entries(userId: string, date: DayKey) {
    const rows = await this.db.select().from(t.foodEntry).where(and(eq(t.foodEntry.userId, userId), eq(t.foodEntry.date, date))).orderBy(asc(t.foodEntry.createdAt));
    return rows.map(DrizzleFood.toEntry);
  }

  async add(userId: string, e: NewFoodEntry) {
    const [row] = await this.db.insert(t.foodEntry).values({ ...e, detection: e.detection ?? null, userId }).returning();
    return DrizzleFood.toEntry(row!);
  }

  async addMany(userId: string, entries: readonly NewFoodEntry[]) {
    if (!entries.length) return;
    await this.db.insert(t.foodEntry).values(entries.map((e) => ({ ...e, detection: e.detection ?? null, userId })));
  }

  async remove(userId: string, id: string) {
    await this.db.delete(t.foodEntry).where(and(eq(t.foodEntry.userId, userId), eq(t.foodEntry.id, id)));
  }

  async dailyTotals(userId: string, from: DayKey, to: DayKey): Promise<FoodDay[]> {
    const rows = await this.db
      .select({
        date: t.foodEntry.date,
        kcal: sql<number>`sum(${t.foodEntry.kcal})`.mapWith(Number),
        protein: sql<number>`sum(${t.foodEntry.protein})`.mapWith(Number),
        fat: sql<number>`sum(${t.foodEntry.fat})`.mapWith(Number),
        carbs: sql<number>`sum(${t.foodEntry.carbs})`.mapWith(Number),
      })
      .from(t.foodEntry)
      .where(and(eq(t.foodEntry.userId, userId), gte(t.foodEntry.date, from), lte(t.foodEntry.date, to)))
      .groupBy(t.foodEntry.date)
      .orderBy(asc(t.foodEntry.date));
    return rows.map(({ date, ...totals }) => ({ date, totals }));
  }
}

class DrizzleWorkouts implements WorkoutRepository {
  constructor(private readonly db: Database) {}

  private async owned(userId: string, id: string) {
    return this.db.query.workout.findFirst({ where: and(eq(t.workout.id, id), eq(t.workout.userId, userId)), with: { sets: true } });
  }

  private static toWorkout(r: NonNullable<Awaited<ReturnType<DrizzleWorkouts['owned']>>>): Workout {
    return {
      id: r.id, date: r.date, title: r.title, programId: r.programId, dayId: r.dayId, startedAt: r.startedAt, endedAt: r.endedAt,
      sets: r.sets
        .map((s) => ({ exerciseId: s.exerciseId, position: s.position, setIndex: s.setIndex, weightKg: s.weightKg, reps: s.reps, done: s.done }))
        .sort((a, b) => a.position - b.position || a.setIndex - b.setIndex),
    };
  }

  async start(userId: string, w: { date: DayKey; title: string; programId: number | null; dayId: string | null }) {
    const [row] = await this.db.insert(t.workout).values({ ...w, userId }).returning();
    return { ...row!, sets: [] } as Workout;
  }

  async get(userId: string, id: string) {
    const r = await this.owned(userId, id);
    return r ? DrizzleWorkouts.toWorkout(r) : null;
  }

  async saveSet(userId: string, workoutId: string, s: WorkoutSetInput) {
    await this.saveSets(userId, workoutId, [s]);
  }

  async saveSets(userId: string, workoutId: string, sets: readonly WorkoutSetInput[]) {
    if (!sets.length) return;
    const [own] = await this.db.select({ id: t.workout.id }).from(t.workout).where(and(eq(t.workout.id, workoutId), eq(t.workout.userId, userId)));
    if (!own) throw new Error('Workout not found');
    await this.db
      .insert(t.workoutSet)
      .values(sets.map((s) => ({ ...s, workoutId })))
      .onConflictDoUpdate({
        target: [t.workoutSet.workoutId, t.workoutSet.exerciseId, t.workoutSet.setIndex],
        set: { weightKg: sql`excluded.weight_kg`, reps: sql`excluded.reps`, done: sql`excluded.done`, position: sql`excluded.position` },
      });
  }

  async finish(userId: string, id: string) {
    await this.db.update(t.workout).set({ endedAt: new Date() }).where(and(eq(t.workout.id, id), eq(t.workout.userId, userId)));
  }

  async importFinished(userId: string, workouts: Parameters<WorkoutRepository['importFinished']>[1]) {
    if (!workouts.length) return;
    const ended = new Date();
    // Ids made here, so each set is tied to its workout without relying on the order RETURNING gives back.
    const withIds = workouts.map((w) => ({ ...w, id: randomUUID() }));
    await this.db.insert(t.workout).values(withIds.map((w) => ({ id: w.id, date: w.date, title: w.title, programId: w.programId, dayId: w.dayId, userId, endedAt: ended })));
    const sets = withIds.flatMap((w) => w.sets.map((s) => ({ ...s, workoutId: w.id })));
    if (sets.length) await this.db.insert(t.workoutSet).values(sets);
  }

  async remove(userId: string, id: string) {
    await this.db.delete(t.workout).where(and(eq(t.workout.id, id), eq(t.workout.userId, userId)));
  }

  async recent(userId: string, limit: number) {
    const rows = await this.db.query.workout.findMany({ where: eq(t.workout.userId, userId), with: { sets: true }, orderBy: [desc(t.workout.date), desc(t.workout.startedAt)], limit });
    return rows.map(DrizzleWorkouts.toWorkout);
  }

  async sessions(userId: string, from?: DayKey): Promise<Session[]> {
    const where = and(eq(t.workout.userId, userId), isNotNull(t.workout.endedAt), from ? gte(t.workout.date, from) : undefined);
    const rows = await this.db.query.workout.findMany({ where, with: { sets: true }, orderBy: [asc(t.workout.date)] });
    return rows.map((w) => {
      const byEx = new Map<string, Session['entries'][number]>();
      for (const s of [...w.sets].sort((a, b) => a.position - b.position || a.setIndex - b.setIndex)) {
        const e = byEx.get(s.exerciseId) ?? { exerciseId: s.exerciseId, sets: [] };
        e.sets.push({ weightKg: s.weightKg, reps: s.reps, done: s.done });
        byEx.set(s.exerciseId, e);
      }
      return { date: w.date, entries: [...byEx.values()] };
    });
  }

  async lastSets(userId: string, exerciseIds: readonly string[]) {
    const out = new Map<string, WorkoutSetInput[]>();
    if (!exerciseIds.length) return out;
    const rows = await this.db
      .select({ s: t.workoutSet, date: t.workout.date, started: t.workout.startedAt })
      .from(t.workoutSet)
      .innerJoin(t.workout, eq(t.workoutSet.workoutId, t.workout.id))
      .where(and(eq(t.workout.userId, userId), isNotNull(t.workout.endedAt), inArray(t.workoutSet.exerciseId, [...exerciseIds]), eq(t.workoutSet.done, true)))
      .orderBy(desc(t.workout.date), desc(t.workout.startedAt), asc(t.workoutSet.setIndex));
    const fromWorkout = new Map<string, string>();
    for (const { s } of rows) {
      const first = fromWorkout.get(s.exerciseId);
      if (first && first !== s.workoutId) continue; // only the most recent workout per exercise
      fromWorkout.set(s.exerciseId, s.workoutId);
      out.set(s.exerciseId, [...(out.get(s.exerciseId) ?? []), { exerciseId: s.exerciseId, position: s.position, setIndex: s.setIndex, weightKg: s.weightKg, reps: s.reps, done: s.done }]);
    }
    return out;
  }
}

class DrizzleCoach implements CoachRepository {
  constructor(private readonly db: Database) {}

  async addFormSet(userId: string, s: Parameters<CoachRepository['addFormSet']>[1]) {
    const [row] = await this.db
      .insert(t.formSet)
      .values({ userId, date: s.date, exerciseId: s.exerciseId, reps: s.reps, score: s.score, repResults: s.repResults, topFaultId: s.topFault?.id ?? null, topFaultMessage: s.topFault?.message ?? null, track: s.track, fps: s.fps })
      .returning({ id: t.formSet.id });
    return row!.id;
  }

  async formSet(userId: string, id: string) {
    const r = await this.db.query.formSet.findFirst({ where: and(eq(t.formSet.id, id), eq(t.formSet.userId, userId)) });
    if (!r) return null;
    return {
      id: r.id, date: r.date, exerciseId: r.exerciseId, reps: r.reps, score: r.score, repResults: r.repResults,
      topFault: r.topFaultId ? { id: r.topFaultId, message: r.topFaultMessage ?? '' } : null, track: r.track, fps: r.fps, createdAt: r.createdAt,
    };
  }

  async formSets(userId: string, from: DayKey) {
    const rows = await this.db.select().from(t.formSet).where(and(eq(t.formSet.userId, userId), gte(t.formSet.date, from)));
    return rows.map((r) => ({ date: r.date, exerciseId: r.exerciseId, score: r.score, reps: r.reps, ...(r.topFaultId ? { topFault: { id: r.topFaultId, message: r.topFaultMessage ?? '' } } : {}) }));
  }

  async recentFormSets(userId: string, limit: number) {
    const rows = await this.db
      .select({ id: t.formSet.id, date: t.formSet.date, exerciseId: t.formSet.exerciseId, reps: t.formSet.reps, score: t.formSet.score, repResults: t.formSet.repResults, topFaultId: t.formSet.topFaultId, topFaultMessage: t.formSet.topFaultMessage, fps: t.formSet.fps, createdAt: t.formSet.createdAt })
      .from(t.formSet)
      .where(eq(t.formSet.userId, userId))
      .orderBy(desc(t.formSet.createdAt))
      .limit(limit);
    return rows.map(({ topFaultId, topFaultMessage, ...r }) => ({ ...r, topFault: topFaultId ? { id: topFaultId, message: topFaultMessage ?? '' } : null }));
  }

  async addPosture(userId: string, p: Parameters<CoachRepository['addPosture']>[1]) {
    const [row] = await this.db.insert(t.postureCheck).values({ ...p, userId }).returning({ id: t.postureCheck.id });
    return row!.id;
  }

  async posture(userId: string) {
    const rows = await this.db.select().from(t.postureCheck).where(eq(t.postureCheck.userId, userId)).orderBy(asc(t.postureCheck.date), asc(t.postureCheck.createdAt));
    return rows.map((r) => ({
      id: r.id, date: r.date, view: r.view, metrics: r.metrics,
      ...(r.forwardHeadDeg !== null ? { forwardHeadDeg: r.forwardHeadDeg } : {}),
      ...(r.shoulderHipRatio !== null ? { shoulderHipRatio: r.shoulderHipRatio } : {}),
    }));
  }

  async log(userId: string, date: DayKey, text: string) {
    const [row] = await this.db.insert(t.coachLog).values({ userId, date, text }).returning({ id: t.coachLog.id });
    return row!.id;
  }

  async removeLog(userId: string, id: string) {
    await this.db.delete(t.coachLog).where(and(eq(t.coachLog.id, id), eq(t.coachLog.userId, userId)));
  }

  async history(userId: string, limit: number) {
    return this.db.select({ date: t.coachLog.date, text: t.coachLog.text }).from(t.coachLog).where(eq(t.coachLog.userId, userId)).orderBy(desc(t.coachLog.createdAt)).limit(limit);
  }
}

export function drizzleRepositories(db: Database): Repositories {
  return { profiles: new DrizzleProfiles(db), body: new DrizzleBody(db), food: new DrizzleFood(db), workouts: new DrizzleWorkouts(db), coach: new DrizzleCoach(db) };
}
