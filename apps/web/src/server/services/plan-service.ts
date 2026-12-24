import {
  addDays, applyPlanAction, currentProgram, DEFAULT_SET_TARGETS, EXERCISE_BY_ID, PROGRAMS, repRangesOf, reviewPlan, sessionsPerWeek, snooze, withThresholds,
  type Advice, type DayKey, type PlanContext, type Rule,
} from '@taper/core';
import { createHash } from 'node:crypto';
import type { Profile, Repositories } from '../repositories/ports';

/** How far back the rules look. Stall detection needs the longest history. */
const LOOKBACK_DAYS = 120;
const KEY_LIFTS = ['bench', 'squat', 'rdl', 'ohp', 'barbell-row', 'lat-pulldown', 'pullup', 'db-press', 'incline-db-press'] as const;

export class AdviceNotFoundError extends Error {
  constructor(id: string) {
    super(`Advice ${id} is no longer current`);
  }
}

/** Reads a user's logs, runs the plan rules, and applies the actions they tap. */
export class PlanService {
  constructor(
    private readonly repos: Repositories,
    private readonly rules?: readonly Rule[],
  ) {}

  async context(userId: string, today: DayKey, profile?: Profile): Promise<PlanContext> {
    const p = profile ?? (await this.repos.profiles.get(userId));
    const from = addDays(today, -LOOKBACK_DAYS);
    const [sessions, weights, foodDays, sleep, formSets, posture, measurements] = await Promise.all([
      this.repos.workouts.sessions(userId, from),
      this.repos.body.weights(userId, from),
      this.repos.food.dailyTotals(userId, addDays(today, -14), today),
      this.repos.body.sleep(userId, addDays(today, -14)),
      this.repos.coach.formSets(userId, addDays(today, -60)),
      this.repos.coach.posture(userId),
      this.repos.body.measurements(userId),
    ]);
    const program = currentProgram(PROGRAMS, p.startDate, today, p.programOverride);
    return {
      today,
      goal: p.goal,
      startDate: p.startDate,
      startWeightKg: p.startWeightKg,
      measurements,
      phase: program.id,
      plannedSessionsPerWeek: sessionsPerWeek(program),
      targets: { kcal: p.kcal, protein: p.protein, fat: p.fat, carbs: p.carbs, kcalStep: p.kcalStep },
      sessions, weights, foodDays, sleep, formSets, posture,
      deload: p.deload,
      catalogue: EXERCISE_BY_ID,
      keyLifts: KEY_LIFTS,
      repRanges: repRangesOf(program),
      setTargets: DEFAULT_SET_TARGETS,
      thresholds: withThresholds(p.thresholds),
      snoozed: p.snoozed,
    };
  }

  async review(userId: string, today: DayKey): Promise<Advice[]> {
    return (await this.reviewWithContext(userId, today)).advice;
  }

  /** The advice and the logs it was computed from, so a screen can show the evidence without reading them twice. */
  async reviewWithContext(userId: string, today: DayKey): Promise<{ advice: Advice[]; context: PlanContext }> {
    const context = await this.context(userId, today);
    return { advice: reviewPlan(context, this.rules), context };
  }

  /**
   * Carries out the action attached to a piece of advice. The advice is recomputed here,
   * so a client can only trigger actions the rules currently offer, with the rules' own numbers.
   * Returns what Undo needs to put everything back.
   */
  async act(userId: string, adviceId: string, today: DayKey): Promise<{ log: string | null; advice: Advice; after: PlanSnapshot; undo: UndoRecord }> {
    await this.repos.profiles.lock(userId);
    const profile = await this.repos.profiles.get(userId);
    const advice = reviewPlan(await this.context(userId, today, profile), this.rules).find((a) => a.id === adviceId);
    if (!advice?.action) throw new AdviceNotFoundError(adviceId);

    const { state, log } = applyPlanAction(
      {
        targets: { kcal: profile.kcal, protein: profile.protein, fat: profile.fat, carbs: profile.carbs, kcalStep: profile.kcalStep },
        deload: profile.deload, snoozed: profile.snoozed, programOverride: profile.programOverride,
      },
      advice.action.action,
      adviceId,
      today,
    );
    const after: PlanSnapshot = {
      kcal: state.targets.kcal, carbs: state.targets.carbs, deload: state.deload, snoozed: state.snoozed, programOverride: state.programOverride ?? null,
    };
    const updated = await this.repos.profiles.update(userId, after);
    const logId = log ? await this.repos.coach.log(userId, today, log) : null;
    return { log, advice, after, undo: { userId, before: snapshotOf(profile), logId, guard: { before: fingerprint(profile), after: fingerprint(updated) } } };
  }

  async dismiss(userId: string, adviceId: string, today: DayKey): Promise<UndoRecord> {
    await this.repos.profiles.lock(userId);
    const p = await this.repos.profiles.get(userId);
    const days = withThresholds(p.thresholds).snoozeDays;
    const next = snooze({ targets: { ...p, kcalStep: p.kcalStep }, deload: p.deload, snoozed: p.snoozed }, adviceId, today, days);
    const updated = await this.repos.profiles.update(userId, { snoozed: next.snoozed });
    return { userId, before: snapshotOf(p), logId: null, guard: { before: fingerprint(p), after: fingerprint(updated) } };
  }

  /**
   * Puts the plan back exactly as it was before an action or a "Not now": targets, deload, phase,
   * snoozes and the plan-history line. The rules read only these, so the same advice comes back.
   * Refused if anything in the profile changed since, in Settings or another tab included, so an old
   * Undo never overwrites a newer change, even one to a field the action itself did not touch.
   */
  async undo(record: UndoRecord): Promise<'undone' | 'already-undone'> {
    await this.repos.profiles.lock(record.userId);
    const now = fingerprint(await this.repos.profiles.get(record.userId));
    if (now === record.guard.before) return 'already-undone'; // a second click, or a retry after a lost response
    if (now !== record.guard.after) throw new UndoConflictError();
    await this.repos.profiles.update(record.userId, record.before);
    if (record.logId) await this.repos.coach.removeLog(record.userId, record.logId);
    return 'undone';
  }
}

/** The profile fields a plan action or a snooze can change. */
export type PlanSnapshot = Pick<Profile, 'kcal' | 'carbs' | 'deload' | 'snoozed' | 'programOverride'>;

/** Everything needed to reverse one change. */
export interface UndoRecord {
  userId: string;
  /** The fields to put back. */
  before: PlanSnapshot;
  /** The plan-history line the change wrote, removed on Undo. */
  logId: string | null;
  /** Fingerprints of the whole profile just before and just after the change. */
  guard: { before: string; after: string };
}

export class UndoConflictError extends Error {
  constructor() {
    super('The plan changed after this, so it can no longer be undone');
  }
}

const snapshotOf = (p: PlanSnapshot): PlanSnapshot => ({ kcal: p.kcal, carbs: p.carbs, deload: p.deload, snoozed: p.snoozed, programOverride: p.programOverride });

/** Key order in stored JSON is not guaranteed, so compare with sorted keys. */
const canonical = (v: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, canonical(x)]))
    : v;
/** Every stored profile field, so a change made anywhere else since shows up. */
const fingerprint = (p: Profile) => createHash('sha256').update(JSON.stringify(canonical({ ...p, userId: undefined }))).digest('base64url');
