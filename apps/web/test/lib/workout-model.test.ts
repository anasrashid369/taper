import { describe, expect, it } from 'vitest';
import { PROGRAMS, type DayKey, type Program, type Session } from '@taper/core';
import { buildSheet, dayExercises, describeSets, doneCount, MAX_SETS, previousSets, readRows } from '@/app/(app)/train/workout-model';

const TODAY = '2027-03-10' as DayKey;
const program: Program = {
  ...PROGRAMS[0]!,
  days: {
    a: { title: 'Day A', focus: 'Test', neck: true, exercises: [{ exerciseId: 'bench', sets: 3, reps: [8, 10] }, { exerciseId: 'plank', sets: 2, reps: [30, 45] }, { exerciseId: 'shrug', sets: 2, reps: [10, 15] }] },
    b: { title: 'Day B', focus: 'Test', neck: false, exercises: [{ exerciseId: 'assisted-pullup', sets: 3, reps: [6, 10] }, { exerciseId: 'pullup', sets: 3, reps: [3, 6] }] },
  },
};
const benchSession = (date: string, reps: number[], kg = 40): Session => ({
  date: date as DayKey,
  entries: [{ exerciseId: 'bench', sets: reps.map((r) => ({ weightKg: kg, reps: r, done: true })) }],
});

describe('dayExercises', () => {
  it('adds the neck block once and never repeats an exercise', () => {
    const ids = dayExercises(program, 'a')!.map((e) => e.exerciseId);
    expect(ids.slice(0, 3)).toEqual(['bench', 'plank', 'shrug']);
    expect(ids).toContain('neck-ext');
    expect(new Set(ids).size).toBe(ids.length); // shrug is in both the day and the neck block
  });
  it('is null for a day that is not in the programme', () => expect(dayExercises(program, 'zz')).toBeNull());
});

describe('previousSets', () => {
  it('takes the latest session before today and ignores today itself', () => {
    const sessions = [benchSession('2027-03-03', [10, 9, 8]), benchSession('2027-03-06', [9, 9, 9]), benchSession(TODAY, [5, 5, 5], 60)];
    expect(previousSets(sessions, 'bench', TODAY).map((s) => s.reps)).toEqual([9, 9, 9]);
  });
  it('skips sessions where the exercise was skipped or had no done set', () => {
    const empty: Session = { date: '2027-03-08' as DayKey, entries: [{ exerciseId: 'bench', sets: [{ weightKg: 40, reps: 0, done: false }] }] };
    expect(previousSets([benchSession('2027-03-01', [8, 8]), empty], 'bench', TODAY)).toHaveLength(2);
    expect(previousSets([], 'bench', TODAY)).toEqual([]);
  });
});

describe('describeSets', () => {
  it('writes one load once, or each load when it changed', () => {
    expect(describeSets([{ weightKg: 40, reps: 10, done: true }, { weightKg: 40, reps: 9, done: true }], false)).toBe('40 kg × 10, 9');
    expect(describeSets([{ weightKg: 40, reps: 10, done: true }, { weightKg: 42.5, reps: 8, done: true }], false)).toBe('40 × 10, 42.5 × 8');
    expect(describeSets([{ weightKg: 0, reps: 30, done: true }], true)).toBe('30 s');
    expect(describeSets([{ weightKg: 0, reps: 6, done: true }], false)).toBe('6 reps');
    expect(describeSets([], false)).toBeNull();
  });
});

describe('buildSheet', () => {
  it('prefills the load from the suggestion and leaves reps blank', () => {
    const sheet = buildSheet(program, 'a', [], [benchSession('2027-03-06', [10, 10, 10])], TODAY);
    const bench = sheet.find((e) => e.exerciseId === 'bench')!;
    expect(bench.rows).toEqual([0, 1, 2].map((setIndex) => ({ setIndex, weightKg: 42.5, reps: null }))); // all sets at the top: one 2.5 kg step
    expect(bench.last).toBe('40 kg × 10, 10, 10');
    expect(bench.tip).toMatch(/42\.5 kg/);
  });
  it('shows saved sets, extra saved sets, and no load column for timed holds', () => {
    const saved = [0, 1, 2, 3].map((i) => ({ exerciseId: 'bench', position: 0, setIndex: i, weightKg: 45, reps: i === 3 ? 0 : 8, done: i !== 3 }));
    const sheet = buildSheet(program, 'a', saved, [], TODAY);
    const bench = sheet.find((e) => e.exerciseId === 'bench')!;
    expect(bench.rows).toHaveLength(4);
    expect(bench.rows[0]).toEqual({ setIndex: 0, weightKg: 45, reps: 8 });
    expect(bench.rows[3]).toEqual({ setIndex: 3, weightKg: 45, reps: null });
    expect(bench.last).toBeNull();
    const plank = sheet.find((e) => e.exerciseId === 'plank')!;
    expect(plank).toMatchObject({ timed: true, weightLabel: null });
  });
  it('labels assistance and added weight', () => {
    const [assisted, pullup] = buildSheet(program, 'b', [], [], TODAY);
    expect(assisted!.weightLabel).toBe('Assistance, kg');
    expect(pullup!.weightLabel).toBe('Added, kg');
  });
});

describe('readRows', () => {
  it('reads rows, counts a row with reps as done and keeps a blank row as not done', () => {
    const r = readRows({ w0: '40', r0: '10', w1: '40,5', r1: '8', w2: '', r2: '' }, 3, false);
    expect(r).toEqual({
      ok: true,
      sets: [
        { setIndex: 0, weightKg: 40, reps: 10, done: true },
        { setIndex: 1, weightKg: 40.5, reps: 8, done: true },
        { setIndex: 2, weightKg: 0, reps: 0, done: false },
      ],
    });
  });
  it('names the set and field that is wrong', () => {
    expect(readRows({ w0: '40', r0: '8.5' }, 1, false)).toMatchObject({ ok: false, field: 'r0', error: expect.stringMatching(/^Set 1: enter whole reps/) });
    expect(readRows({ w0: '40', r0: '8', w1: '900', r1: '8' }, 2, false)).toMatchObject({ ok: false, field: 'w1' });
    expect(readRows({ w0: 'abc', r0: '8' }, 1, false)).toMatchObject({ ok: false, field: 'w0' });
    expect(readRows({ r0: '-1' }, 1, false)).toMatchObject({ ok: false, field: 'r0' });
  });
  it('takes seconds for holds and ignores any load sent with them', () => {
    expect(readRows({ w0: '20', r0: '45' }, 1, true)).toEqual({ ok: true, sets: [{ setIndex: 0, weightKg: 0, reps: 45, done: true }] });
    expect(readRows({ r0: '700' }, 1, true)).toMatchObject({ ok: false, error: expect.stringMatching(/seconds/) });
  });
  it('has a set limit the form and the server share', () => {
    expect(MAX_SETS).toBe(8);
    expect(doneCount([{ exerciseId: 'x', position: 0, setIndex: 0, weightKg: 0, reps: 5, done: true }, { exerciseId: 'x', position: 0, setIndex: 1, weightKg: 0, reps: 0, done: false }])).toBe(1);
  });
});
