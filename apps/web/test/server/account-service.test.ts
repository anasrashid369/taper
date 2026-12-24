import { describe, expect, it } from 'vitest';
import { moveUserData } from '@/server/services/account-service';
import { seedDemo } from '@/server/services/demo-seed';
import { freshDb, newUser } from './helpers';

describe('moveUserData', () => {
  it('moves everything a demo user logged to their new account', async () => {
    const env = await freshDb('demo');
    await seedDemo(env.repos, 'demo', '2027-03-17');
    const real = await newUser(env.db, 'real');
    const before = await env.repos.workouts.sessions('demo');

    await moveUserData(env.db, 'demo', real);

    expect(await env.repos.workouts.sessions(real)).toEqual(before);
    expect((await env.repos.body.weights(real)).length).toBeGreaterThan(50);
    expect(await env.repos.coach.posture(real)).toHaveLength(6);
    expect(await env.repos.body.measurements(real)).toHaveLength(2);
    expect(await env.repos.profiles.get(real)).toMatchObject({ onboarded: true, goal: 'lean-bulk', sex: 'male', startDate: '2027-01-18', heightCm: 184 });
    expect(await env.repos.workouts.sessions('demo')).toEqual([]);
  }, 60_000); // seeds eight weeks of data into a fresh database: slow when the machine is busy
});
