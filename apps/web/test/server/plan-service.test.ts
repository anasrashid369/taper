import { addDays } from '@taper/core';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AdviceNotFoundError, PlanService } from '@/server/services/plan-service';
import { freshDb, newUser } from './helpers';

const TODAY = '2027-03-17';
let env: Awaited<ReturnType<typeof freshDb>>;
let plan: PlanService;

beforeAll(async () => {
  env = await freshDb();
  plan = new PlanService(env.repos);
});

beforeEach(async () => {
  env = { ...env, userId: await newUser(env.db) };
  await env.repos.profiles.update(env.userId, { startDate: '2027-01-04', onboarded: true });
});

async function flatScaleOnTarget() {
  for (let i = 0; i < 21; i++) await env.repos.body.logWeight(env.userId, addDays(TODAY, -i), 62);
  for (let i = 1; i <= 7; i++) {
    await env.repos.food.add(env.userId, { date: addDays(TODAY, -i), slot: 'lunch', name: 'Day', foodId: null, amount: 1, unit: 'day', kcal: 2800, protein: 140, fat: 70, carbs: 400, source: 'custom' });
  }
}

describe('PlanService', () => {
  it('raises calories end to end and records why', async () => {
    await flatScaleOnTarget();
    expect((await plan.review(env.userId, TODAY)).map((a) => a.id)).toContain('kcal-up');

    const { log } = await plan.act(env.userId, 'kcal-up', TODAY);
    expect(log).toContain('2950');
    expect(await env.repos.profiles.get(env.userId)).toMatchObject({ kcal: 2950, carbs: 445 });
    expect((await env.repos.coach.history(env.userId, 5))[0]!.text).toContain('2950');

    // the advice is snoozed now, so a second tap (or a replayed request) is refused
    await expect(plan.act(env.userId, 'kcal-up', TODAY)).rejects.toBeInstanceOf(AdviceNotFoundError);
  });

  it('applies the 5 kg step once and never offers it again', async () => {
    await env.repos.profiles.update(env.userId, { goal: 'lean-bulk', startWeightKg: 59 });
    for (let i = 0; i < 7; i++) await env.repos.body.logWeight(env.userId, addDays(TODAY, -i), 64.3);
    await plan.act(env.userId, 'bulk-5kg', TODAY);
    expect(await env.repos.profiles.get(env.userId)).toMatchObject({ kcal: 2950, snoozed: { 'bulk-5kg': '9999-12-31' } });
    expect((await plan.review(env.userId, TODAY)).map((a) => a.id)).not.toContain('bulk-5kg');
  });

  it('moves to Phase 2 and remembers it', async () => {
    await env.repos.profiles.update(env.userId, { goal: 'lean-bulk', startDate: '2026-12-01' });
    for (const [id, kg] of [['bench', 57.5], ['squat', 80]] as const) {
      for (let i = 0; i < 6; i++) {
        const wk = await env.repos.workouts.start(env.userId, { date: addDays(TODAY, -40 + i * 7), title: 'S', programId: 1, dayId: null });
        await env.repos.workouts.saveSets(env.userId, wk.id, [0, 1].map((s) => ({ exerciseId: id, position: 0, setIndex: s, weightKg: kg, reps: 5, done: true })));
        await env.repos.workouts.finish(env.userId, wk.id);
      }
    }
    for (let i = 1; i <= 7; i++) {
      await env.repos.food.add(env.userId, { date: addDays(TODAY, -i), slot: 'lunch', name: 'Day', foodId: null, amount: 1, unit: 'day', kcal: 2800, protein: 140, fat: 70, carbs: 400, source: 'custom' });
    }
    const { log } = await plan.act(env.userId, 'phase-up', TODAY);
    expect(log).toBe('Moved to Phase 2.');
    expect((await env.repos.profiles.get(env.userId)).programOverride).toBe(2);
    expect((await plan.context(env.userId, TODAY)).phase).toBe(2);
  });

  it('refuses actions the rules are not offering', async () => {
    await expect(plan.act(env.userId, 'deload', TODAY)).rejects.toBeInstanceOf(AdviceNotFoundError);
  });

  it('dismisses advice for the configured number of days', async () => {
    await flatScaleOnTarget();
    await plan.dismiss(env.userId, 'kcal-up', TODAY);
    expect((await plan.review(env.userId, TODAY)).map((a) => a.id)).not.toContain('kcal-up');
    expect((await env.repos.profiles.get(env.userId)).snoozed).toEqual({ 'kcal-up': addDays(TODAY, 7) });
  });

  it('starts a deload when the rules call for it', async () => {
    for (let w = 0; w < 6; w++) {
      for (const d of [0, 1, 3, 4]) {
        const date = addDays('2027-02-01', w * 7 + d);
        const wk = await env.repos.workouts.start(env.userId, { date, title: 'S', programId: 1, dayId: null });
        await env.repos.workouts.saveSet(env.userId, wk.id, { exerciseId: 'lat-pulldown', position: 0, setIndex: 0, weightKg: 40, reps: 9, done: true });
        await env.repos.workouts.finish(env.userId, wk.id);
      }
    }
    await plan.act(env.userId, 'deload', TODAY);
    expect((await env.repos.profiles.get(env.userId)).deload).toEqual({ from: TODAY, to: '2027-03-23' });
    expect((await plan.review(env.userId, TODAY))[0]!.id).toBe('deload-on');
  });
});
