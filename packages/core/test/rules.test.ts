import { describe, expect, it } from 'vitest';
import {
  addDays, ConsistencyRule, DeloadRule, FormRule, IntakeRule, LoadProgressionRule, PostureRule, ScaleTrendRule, SleepRule, VolumeRule, withThresholds,
} from '../src';
import { context, eating, fullWeeks, session, TODAY, weighIns } from './fixtures';

const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe('IntakeRule', () => {
  const rule = new IntakeRule();
  it('flags eating under 88% of target', () => {
    const [a] = rule.evaluate(context({ foodDays: eating(2400) }));
    expect(a).toMatchObject({ id: 'eat', severity: 'act' });
    expect(a!.title).toContain('400 kcal under');
  });
  it('stays quiet right at the threshold', () => {
    expect(rule.evaluate(context({ foodDays: eating(2800 * 0.88) }))).toEqual([]);
  });
  it('flags low protein when calories are fine', () => {
    expect(ids(rule.evaluate(context({ foodDays: eating(2800, 100) })))).toEqual(['protein']);
  });
  it('needs four logged days, ignoring near-empty days and today', () => {
    const days = [...eating(2000, 140, 3), { date: TODAY, totals: { kcal: 500, protein: 10, fat: 5, carbs: 80 } }, { date: addDays(TODAY, -5), totals: { kcal: 300, protein: 5, fat: 2, carbs: 50 } }];
    expect(rule.evaluate(context({ foodDays: days }))).toEqual([]);
  });
});

describe('ScaleTrendRule', () => {
  const rule = new ScaleTrendRule();
  it('raises calories when the scale is flat and intake is on target', () => {
    const [a] = rule.evaluate(context({ weights: weighIns(62, 0), foodDays: eating(2800) }));
    expect(a).toMatchObject({ id: 'kcal-up', severity: 'act', action: { action: { type: 'adjustCalories', deltaKcal: 150 } } });
  });
  it('defers to the intake rule when the user is under-eating', () => {
    expect(rule.evaluate(context({ weights: weighIns(62, 0), foodDays: eating(2000) }))).toEqual([]);
  });
  it('lowers calories when gaining faster than the band allows', () => {
    expect(ids(rule.evaluate(context({ weights: weighIns(62, 0.6) })))).toEqual(['kcal-down']);
  });
  it('confirms a gain inside the band', () => {
    expect(ids(rule.evaluate(context({ weights: weighIns(62, 0.2) })))).toEqual(['scale-ok']);
  });
  it('waits for enough weigh-ins and programme weeks', () => {
    expect(rule.evaluate(context({ weights: weighIns(62, 0, 7) }))).toEqual([]);
    expect(rule.evaluate(context({ weights: weighIns(62, 0), startDate: addDays(TODAY, -10) }))).toEqual([]);
  });
  it('uses the slower band after six months', () => {
    // 0.07 kg/week is too slow in month 2 (band 0.15-0.25) but on plan in month 14 (band 0.1-0.15)
    const early = context({ weights: weighIns(62, 0.07), foodDays: eating(2800) });
    const later = context({ weights: weighIns(70, 0.07), startDate: '2026-01-05', foodDays: eating(2800) });
    expect(ids(rule.evaluate(early))).toEqual(['kcal-up']);
    expect(ids(rule.evaluate(later))).toEqual(['scale-ok']);
  });
  it('honours a custom calorie step', () => {
    const [a] = rule.evaluate(context({ weights: weighIns(62, 0), targets: { kcal: 2800, protein: 135, fat: 80, carbs: 410, kcalStep: 200 } }));
    expect(a!.action!.action).toMatchObject({ deltaKcal: 200 });
  });
});

describe('ScaleTrendRule on other goals', () => {
  const rule = new ScaleTrendRule();
  const cut = (perWeek: number) => context({ goal: 'fat-loss', weights: weighIns(90, perWeek), foodDays: eating(2800) });
  it('lowers calories when a cut stalls', () => {
    const [a] = rule.evaluate(cut(0));
    expect(a).toMatchObject({ id: 'kcal-down', severity: 'act', action: { action: { deltaKcal: -150 } } });
    expect(a!.title).toContain('stalled');
  });
  it('confirms a loss of 0.5-1% a week', () => {
    // 90 kg: band is a loss of 0.45-0.9 kg a week
    expect(ids(rule.evaluate(cut(-0.6)))).toEqual(['scale-ok']);
  });
  it('adds food when losing too fast', () => {
    const [a] = rule.evaluate(cut(-1.4));
    expect(a).toMatchObject({ id: 'kcal-up', severity: 'watch' });
    expect(a!.title).toContain('Losing fast');
  });
  it('never tells someone cutting to raise calories because the scale is flat', () => {
    expect(ids(rule.evaluate(cut(0)))).not.toContain('kcal-up');
  });
  it('holds weight steady for general fitness', () => {
    const fit = (perWeek: number) => context({ goal: 'fitness', weights: weighIns(75, perWeek), foodDays: eating(2800) });
    expect(ids(rule.evaluate(fit(0)))).toEqual(['scale-ok']);
    expect(ids(rule.evaluate(fit(0.5)))).toEqual(['kcal-down']);
    expect(rule.evaluate(fit(0.5))[0]!.title).toContain('creeping up');
  });
});

describe('DeloadRule', () => {
  const rule = new DeloadRule();
  const stalled = (id: string) => [60, 62, 63, 63, 62, 63].map((w, i) => session(addDays('2027-02-01', i * 4), id, [[w, 5]]));

  it('calls a deload when two main lifts stall', () => {
    const [a] = rule.evaluate(context({ sessions: [...stalled('bench'), ...stalled('squat')] }));
    expect(a).toMatchObject({ id: 'deload', severity: 'act', action: { action: { type: 'startDeload', days: 7 } } });
  });
  it('flags a single stalled lift without a deload', () => {
    expect(ids(rule.evaluate(context({ sessions: stalled('bench') })))).toEqual(['stall-bench']);
  });
  it('does not call a stall while the lift is still climbing', () => {
    const climbing = [60, 62, 63, 64, 65, 66].map((w, i) => session(addDays('2027-02-01', i * 4), 'bench', [[w, 5]]));
    expect(rule.evaluate(context({ sessions: climbing }))).toEqual([]);
  });
  it('suggests a deload after six straight training weeks', () => {
    const [a] = rule.evaluate(context({ sessions: fullWeeks('2027-02-01', 6) }));
    expect(a).toMatchObject({ id: 'deload', severity: 'watch' });
  });
  it('reports an active deload and offers to end it', () => {
    expect(ids(rule.evaluate(context({ deload: { from: addDays(TODAY, -2), to: addDays(TODAY, 4) } })))).toEqual(['deload-on']);
  });
  it('stays quiet within three weeks of the last deload', () => {
    expect(rule.evaluate(context({ sessions: fullWeeks('2027-02-01', 6), deload: { from: addDays(TODAY, -20), to: addDays(TODAY, -14) } }))).toEqual([]);
  });
});

describe('LoadProgressionRule', () => {
  const rule = new LoadProgressionRule();
  it('lists lifts that earned more weight', () => {
    const [a] = rule.evaluate(context({ sessions: [session('2027-03-15', 'bench', [[40, 10], [40, 10], [40, 10]])] }));
    expect(a!.body).toContain('Bench press: 42.5 kg');
  });
  it('uses only the latest session of each lift', () => {
    const s = [session('2027-03-08', 'bench', [[40, 10], [40, 10]]), session('2027-03-15', 'bench', [[42.5, 8], [42.5, 7]])];
    expect(rule.evaluate(context({ sessions: s }))).toEqual([]);
  });
  it('is silent during a deload', () => {
    const s = [session('2027-03-15', 'bench', [[40, 10], [40, 10]])];
    expect(rule.evaluate(context({ sessions: s, deload: { from: TODAY, to: addDays(TODAY, 6) } }))).toEqual([]);
  });
});

describe('ConsistencyRule and VolumeRule', () => {
  const lastWeek = '2027-03-08';
  it('acts on two or more missed sessions', () => {
    expect(ids(new ConsistencyRule().evaluate(context({ sessions: fullWeeks(lastWeek, 1).slice(0, 2) })))).toEqual(['missed']);
  });
  it('watches one missed session', () => {
    expect(ids(new ConsistencyRule().evaluate(context({ sessions: fullWeeks(lastWeek, 1).slice(0, 3) })))).toEqual(['missed1']);
  });
  it('checks volume only from phase 2', () => {
    const sessions = fullWeeks(lastWeek, 1);
    expect(new VolumeRule().evaluate(context({ sessions }))).toEqual([]);
    const [a] = new VolumeRule().evaluate(context({ sessions, phase: 2 }));
    expect(a!.title).toContain('side shoulders'); // only lats were trained
    expect(a!.title).not.toContain('lats');
  });
});

describe('SleepRule', () => {
  const nights = (h: number, n = 5) => Array.from({ length: n }, (_, i) => ({ date: addDays(TODAY, -i), hours: h }));
  it('flags short sleep', () => expect(ids(new SleepRule().evaluate(context({ sleep: nights(6) })))).toEqual(['sleep']));
  it('is fine at seven hours', () => expect(new SleepRule().evaluate(context({ sleep: nights(7) }))).toEqual([]));
  it('respects a custom floor', () => expect(new SleepRule().evaluate(context({ sleep: nights(6), thresholds: withThresholds({ minSleepHours: 6 }) }))).toEqual([]));
});

describe('FormRule and PostureRule', () => {
  const fault = { id: 'knees-in', message: 'Knees cave in. Push them out.' };
  it('names the most frequent fault', () => {
    const sets = [1, 2, 3].map((i) => ({ date: addDays(TODAY, -i), exerciseId: 'squat', score: 70, reps: 5, topFault: fault }));
    expect(new FormRule().evaluate(context({ formSets: sets }))[0]!.title).toContain('knees cave in');
  });
  it('celebrates rising scores', () => {
    const sets = [60, 62, 80, 82].map((score, i) => ({ date: addDays(TODAY, -10 + i), exerciseId: 'squat', score, reps: 5 }));
    expect(ids(new FormRule().evaluate(context({ formSets: sets })))).toEqual(['form-up']);
  });
  it('tracks forward head and shoulder-to-hip ratio', () => {
    const posture = [
      { date: '2027-01-05', view: 'side' as const, forwardHeadDeg: 18 },
      { date: '2027-03-10', view: 'side' as const, forwardHeadDeg: 12 },
      { date: '2027-01-05', view: 'front' as const, shoulderHipRatio: 1.32 },
      { date: '2027-03-10', view: 'front' as const, shoulderHipRatio: 1.38 },
    ];
    expect(ids(new PostureRule().evaluate(context({ posture })))).toEqual(['posture-up', 'taper-up']);
  });
  it('warns when forward head gets worse', () => {
    const posture = [{ date: '2027-01-05', view: 'side' as const, forwardHeadDeg: 10 }, { date: '2027-03-10', view: 'side' as const, forwardHeadDeg: 16 }];
    expect(ids(new PostureRule().evaluate(context({ posture })))).toEqual(['posture-down']);
  });
});
