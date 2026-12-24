import { beforeAll, describe, expect, it } from 'vitest';
import { PlanService } from '@/server/services/plan-service';
import { seedDemo } from '@/server/services/demo-seed';
import { freshDb } from './helpers';

const TODAY = '2027-03-17';

describe('seedDemo', () => {
  let ids: string[] = [];
  let env: Awaited<ReturnType<typeof freshDb>>;

  beforeAll(async () => {
    env = await freshDb();
    const t0 = performance.now();
    await seedDemo(env.repos, env.userId, TODAY);
    console.info(`demo seeded in ${Math.round(performance.now() - t0)} ms`);
    ids = (await new PlanService(env.repos).review(env.userId, TODAY)).map((a) => a.id);
  });

  it('shows off the main plan rules', () => {
    expect(ids).toEqual(expect.arrayContaining(['kcal-up', 'deload', 'add-weight', 'sleep', 'form', 'posture-up', 'taper-up', 'missed1', 'tape-ok']));
  });

  it('follows the skinny-to-muscular track with no tape reminder due', async () => {
    expect((await env.repos.profiles.get(env.userId)).goal).toBe('lean-bulk');
    expect(ids).not.toContain('measure-due');
    expect(await env.repos.body.measurements(env.userId)).toHaveLength(2);
  });

  it('marks the account as onboarded with a start date eight weeks ago', async () => {
    expect(await env.repos.profiles.get(env.userId)).toMatchObject({ onboarded: true, startDate: '2027-01-18' });
  });

  it('logs food near the calorie target', async () => {
    const days = await env.repos.food.dailyTotals(env.userId, '2027-03-07', '2027-03-16');
    expect(days).toHaveLength(10);
    for (const d of days) expect(d.totals.kcal).toBeGreaterThan(2800 * 0.9);
  });
});

describe('seedDemo under concurrency', () => {
  it('seeds once when two requests race', async () => {
    const env = await freshDb('racer');
    const results = await Promise.all([seedDemo(env.repos, 'racer', TODAY), seedDemo(env.repos, 'racer', TODAY)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const sessions = await env.repos.workouts.sessions('racer');
    expect(new Set(sessions.map((s) => s.date)).size).toBe(sessions.length); // no duplicate workouts
  });
});
