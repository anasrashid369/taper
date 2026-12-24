import { beforeAll, describe, expect, it } from 'vitest';
import * as t from '@/server/db/schema';
import { freshDb } from './helpers';

let env: Awaited<ReturnType<typeof freshDb>>;
beforeAll(async () => {
  env = await freshDb();
  await env.db.insert(t.user).values({ id: 'other', name: 'Other', email: 'other@example.com' });
});

describe('profiles', () => {
  it('creates a default profile on first read', async () => {
    const p = await env.repos.profiles.get(env.userId);
    expect(p).toMatchObject({ kcal: 2800, onboarded: false, deload: null, timezone: 'UTC' });
  });
  it('updates deload and onboarding', async () => {
    const p = await env.repos.profiles.update(env.userId, { deload: { from: '2027-03-01', to: '2027-03-07' }, onboarded: true, startDate: '2027-01-04' });
    expect(p).toMatchObject({ deload: { from: '2027-03-01', to: '2027-03-07' }, onboarded: true, startDate: '2027-01-04' });
    expect((await env.repos.profiles.update(env.userId, { deload: null })).deload).toBeNull();
  });
});

describe('body logs', () => {
  it('keeps one weigh-in per day (last one wins)', async () => {
    await env.repos.body.logWeight(env.userId, '2027-01-05', 59.2);
    await env.repos.body.logWeight(env.userId, '2027-01-05', 59.4);
    await env.repos.body.logWeight(env.userId, '2027-01-06', 59.5);
    expect(await env.repos.body.weights(env.userId)).toEqual([{ date: '2027-01-05', kg: 59.4 }, { date: '2027-01-06', kg: 59.5 }]);
    expect(await env.repos.body.weights('other')).toEqual([]);
  });
});

describe('measurements', () => {
  it('keeps one tape check per day, oldest first, and isolates users', async () => {
    await env.repos.body.logMeasurement(env.userId, { date: '2027-02-01', cm: { waist: 72, chest: 88 } });
    await env.repos.body.logMeasurement(env.userId, { date: '2027-01-04', cm: { waist: 71.5 } });
    await env.repos.body.logMeasurement(env.userId, { date: '2027-02-01', cm: { waist: 72.4, arm: 27 } });
    expect(await env.repos.body.measurements(env.userId)).toEqual([
      { date: '2027-01-04', cm: { waist: 71.5 } },
      { date: '2027-02-01', cm: { waist: 72.4, arm: 27 } },
    ]);
    expect(await env.repos.body.measurements('other')).toEqual([]);
  });
  it('stores the low-fat meals preference', async () => {
    expect((await env.repos.profiles.get(env.userId)).lowFatMeals).toBe(false);
    expect((await env.repos.profiles.update(env.userId, { lowFatMeals: true })).lowFatMeals).toBe(true);
  });
});

describe('food', () => {
  it('totals each day and isolates users', async () => {
    const base = { slot: 'lunch', foodId: 'rice', unit: 'g', source: 'library' as const, name: 'Rice' };
    await env.repos.food.add(env.userId, { ...base, date: '2027-01-05', amount: 150, kcal: 195, protein: 4, fat: 0.5, carbs: 42 });
    await env.repos.food.add(env.userId, { ...base, date: '2027-01-05', amount: 100, kcal: 130, protein: 2.7, fat: 0.3, carbs: 28 });
    const other = await env.repos.food.add('other', { ...base, date: '2027-01-05', amount: 100, kcal: 999, protein: 0, fat: 0, carbs: 0 });
    const [day] = await env.repos.food.dailyTotals(env.userId, '2027-01-01', '2027-01-31');
    expect(day).toMatchObject({ date: '2027-01-05', totals: { kcal: 325 } });
    await env.repos.food.remove(env.userId, other.id); // not theirs: must not delete
    expect(await env.repos.food.entries('other', '2027-01-05')).toHaveLength(1);
  });
});

describe('workouts', () => {
  it('turns finished workouts into sessions and finds the last sets', async () => {
    const w1 = await env.repos.workouts.start(env.userId, { date: '2027-01-04', title: 'Upper 1', programId: 1, dayId: 'u1' });
    await env.repos.workouts.saveSet(env.userId, w1.id, { exerciseId: 'bench', position: 0, setIndex: 0, weightKg: 40, reps: 10, done: true });
    await env.repos.workouts.saveSet(env.userId, w1.id, { exerciseId: 'bench', position: 0, setIndex: 1, weightKg: 40, reps: 9, done: true });
    await env.repos.workouts.saveSet(env.userId, w1.id, { exerciseId: 'bench', position: 0, setIndex: 1, weightKg: 40, reps: 10, done: true }); // edit
    await env.repos.workouts.finish(env.userId, w1.id);
    const open = await env.repos.workouts.start(env.userId, { date: '2027-01-08', title: 'Upper 2', programId: 1, dayId: 'u2' });
    await env.repos.workouts.saveSet(env.userId, open.id, { exerciseId: 'bench', position: 0, setIndex: 0, weightKg: 45, reps: 3, done: true });

    const sessions = await env.repos.workouts.sessions(env.userId);
    expect(sessions).toEqual([{ date: '2027-01-04', entries: [{ exerciseId: 'bench', sets: [{ weightKg: 40, reps: 10, done: true }, { weightKg: 40, reps: 10, done: true }] }] }]);
    const last = await env.repos.workouts.lastSets(env.userId, ['bench']);
    expect(last.get('bench')?.map((s) => s.reps)).toEqual([10, 10]); // unfinished workout ignored
  });
  it('refuses to write sets into another user\'s workout', async () => {
    const w = await env.repos.workouts.start('other', { date: '2027-01-04', title: 'X', programId: null, dayId: null });
    await expect(env.repos.workouts.saveSet(env.userId, w.id, { exerciseId: 'bench', position: 0, setIndex: 0, weightKg: 1, reps: 1, done: true })).rejects.toThrow('not found');
  });
});
