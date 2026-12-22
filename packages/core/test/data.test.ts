import { describe, expect, it } from 'vitest';
import { atwaterKcal, currentProgram, EXERCISE_BY_ID, EXERCISES, FOODS, GOAL_INFO, GOALS, macrosFor, targetsFor, NECK_BLOCK, plannedDay, PROGRAMS, repRangesOf, sessionsPerWeek } from '../src';

describe('exercise library', () => {
  it('has unique ids', () => expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length));
  it('only suggests alternatives that exist', () => {
    const missing = EXERCISES.flatMap((e) => e.alternatives.filter((a) => !EXERCISE_BY_ID.has(a)).map((a) => `${e.id} -> ${a}`));
    expect(missing).toEqual([]);
  });
  it('gives every exercise steps, cues and mistakes', () => {
    expect(EXERCISES.filter((e) => !e.steps.length || !e.cues.length || !e.mistakes.length).map((e) => e.id)).toEqual([]);
  });
});

describe('programmes', () => {
  const all = PROGRAMS.flatMap((p) => Object.values(p.days).flatMap((d) => d.exercises)).concat(NECK_BLOCK);
  it('only use exercises from the library', () => expect(all.filter((e) => !EXERCISE_BY_ID.has(e.exerciseId)).map((e) => e.exerciseId)).toEqual([]));
  it('have valid rep ranges and set counts', () => expect(all.filter((e) => e.reps[0] > e.reps[1] || e.sets < 1)).toEqual([]));
  it('cover every month without gaps', () => {
    PROGRAMS.slice(1).forEach((p, i) => expect(p.months[0]).toBe(PROGRAMS[i]!.months[1]));
  });
  it('pick the phase from the start date', () => {
    expect(currentProgram(PROGRAMS, '2027-01-04', '2027-03-01').id).toBe(1);
    expect(currentProgram(PROGRAMS, '2027-01-04', '2027-09-01').id).toBe(2);
    expect(currentProgram(PROGRAMS, '2027-01-04', '2030-01-01').id).toBe(3);
    expect(currentProgram(PROGRAMS, null, '2027-03-01').id).toBe(1);
    expect(currentProgram(PROGRAMS, '2027-01-04', '2027-03-01', 3).id).toBe(3);
  });
  it('plan Monday as a training day and Wednesday as rest in phase 1', () => {
    const p1 = PROGRAMS[0]!;
    expect(plannedDay(p1, '2027-01-04')?.title).toBe('Upper 1');
    expect(plannedDay(p1, '2027-01-06')).toBeNull();
    expect(sessionsPerWeek(p1)).toBe(4);
  });
  it('merges rep ranges for repeated exercises', () => {
    expect(repRangesOf(PROGRAMS[0]!).get('assisted-pullup')).toEqual([4, 8]);
  });
});

describe('foods', () => {
  it('have energy consistent with their macros (within 15% or 25 kcal)', () => {
    const off = FOODS.filter((f) => Math.abs(atwaterKcal(f) - f.kcal) > Math.max(25, f.kcal * 0.15)).map((f) => `${f.id}: ${f.kcal} vs ${Math.round(atwaterKcal(f))}`);
    expect(off).toEqual([]);
  });
  it('scale per 100 g and per piece', () => {
    const rice = FOODS.find((f) => f.id === 'rice')!;
    expect(macrosFor(rice, 150).kcal).toBeCloseTo(195);
    const roti = FOODS.find((f) => f.id === 'roti')!;
    expect(macrosFor(roti, 2).kcal).toBe(220);
    expect(macrosFor(roti, -1).kcal).toBe(0);
  });
  it('sets targets from body stats and goal', () => {
    const body = { weightKg: 59, heightCm: 184, age: 21, sex: 'male' as const };
    const build = targetsFor('muscle', body);
    expect(build.kcal).toBe(2850); // Mifflin-St Jeor 1640 x 1.55 + 300
    expect(build.protein).toBe(118);
    for (const g of GOALS) expect(atwaterKcal(targetsFor(g, body))).toBeCloseTo(targetsFor(g, body).kcal, -1);
  });
  it('orders goals by energy and keeps a floor', () => {
    const body = { weightKg: 95, heightCm: 178, age: 35, sex: 'male' as const };
    const kcal = Object.fromEntries(GOALS.map((g) => [g, targetsFor(g, body).kcal]));
    expect(kcal['fat-loss']).toBeLessThan(kcal.fitness!);
    expect(kcal.fitness).toBeLessThan(kcal.strength!);
    expect(kcal.strength).toBeLessThan(kcal.muscle!);
    expect(targetsFor('fat-loss', { weightKg: 45, heightCm: 150, age: 60, sex: 'female' }).kcal).toBe(1200);
    expect(targetsFor('fat-loss', { weightKg: 140, heightCm: 190, age: 30, sex: 'male' }).protein).toBe(220);
  });
  it('describes each goal', () => {
    for (const g of GOALS) expect(GOAL_INFO[g].label.length).toBeGreaterThan(3);
  });
});
