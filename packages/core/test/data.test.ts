import { describe, expect, it } from 'vitest';
import { atwaterKcal, currentProgram, EXERCISE_BY_ID, EXERCISES, FOODS, leanBulkTargets, macrosFor, NECK_BLOCK, plannedDay, PROGRAMS, repRangesOf, sessionsPerWeek } from '../src';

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
  it('suggests lean-bulk targets that add up', () => {
    const t = leanBulkTargets(59);
    expect(t.kcal).toBe(2800);
    expect(atwaterKcal(t)).toBeCloseTo(t.kcal, -1);
  });
});
