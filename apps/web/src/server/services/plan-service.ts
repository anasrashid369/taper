import {
  addDays, applyPlanAction, currentProgram, DEFAULT_SET_TARGETS, EXERCISE_BY_ID, PROGRAMS, repRangesOf, reviewPlan, sessionsPerWeek, snooze, withThresholds,
  type Advice, type DayKey, type PlanContext, type Rule,
} from '@taper/core';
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
    return reviewPlan(await this.context(userId, today), this.rules);
  }

  /**
   * Carries out the action attached to a piece of advice. The advice is recomputed here,
   * so a client can only trigger actions the rules currently offer, with the rules' own numbers.
   */
  async act(userId: string, adviceId: string, today: DayKey): Promise<{ log: string | null; advice: Advice }> {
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
    await this.repos.profiles.update(userId, {
      kcal: state.targets.kcal, carbs: state.targets.carbs, deload: state.deload, snoozed: state.snoozed, programOverride: state.programOverride ?? null,
    });
    if (log) await this.repos.coach.log(userId, today, log);
    return { log, advice };
  }

  async dismiss(userId: string, adviceId: string, today: DayKey): Promise<void> {
    const p = await this.repos.profiles.get(userId);
    const days = withThresholds(p.thresholds).snoozeDays;
    const next = snooze({ targets: { ...p, kcalStep: p.kcalStep }, deload: p.deload, snoozed: p.snoozed }, adviceId, today, days);
    await this.repos.profiles.update(userId, { snoozed: next.snoozed });
  }
}
