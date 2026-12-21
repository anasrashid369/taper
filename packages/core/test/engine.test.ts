import { describe, expect, it } from 'vitest';
import { applyPlanAction, needsAttention, reviewPlan, snooze, type Rule } from '../src';
import { context, eating, TODAY, weighIns } from './fixtures';

describe('reviewPlan', () => {
  it('sorts by severity, most urgent first', () => {
    const out = reviewPlan(context({ foodDays: eating(2800, 100), weights: weighIns(62, 0.6), sleep: [] }));
    expect(out.map((a) => a.severity)).toEqual([...out.map((a) => a.severity)].sort((a, b) => ['act', 'watch', 'good'].indexOf(a) - ['act', 'watch', 'good'].indexOf(b)));
  });
  it('says nothing to review before the programme starts', () => {
    expect(reviewPlan(context({ startDate: '2027-06-01' }))).toEqual([expect.objectContaining({ id: 'quiet', title: 'Nothing to review yet' })]);
  });
  it('hides snoozed advice until the snooze ends', () => {
    const ctx = context({ foodDays: eating(2000) });
    expect(reviewPlan({ ...ctx, snoozed: { eat: TODAY } }).map((a) => a.id)).not.toContain('eat');
    expect(reviewPlan({ ...ctx, snoozed: { eat: '2027-03-16' } }).map((a) => a.id)).toContain('eat');
  });
  it('accepts custom rules without changing the engine (open/closed)', () => {
    const custom: Rule = { id: 'hydration', evaluate: () => [{ id: 'water', severity: 'watch', title: 'Drink water', body: '3 litres a day.' }] };
    expect(reviewPlan(context(), [custom]).map((a) => a.id)).toEqual(['water']);
  });
  it('drops duplicate ids from different rules', () => {
    const r: Rule = { id: 'r', evaluate: () => [{ id: 'x', severity: 'good', title: 'a', body: '' }] };
    expect(reviewPlan(context(), [r, r])).toHaveLength(1);
  });
  it('counts advice that needs attention', () => {
    expect(needsAttention([{ id: 'a', severity: 'act', title: '', body: '' }, { id: 'b', severity: 'good', title: '', body: '' }])).toBe(1);
  });
});

describe('applyPlanAction', () => {
  const state = { targets: { kcal: 2800, protein: 135, fat: 80, carbs: 410, kcalStep: 150 }, deload: null, snoozed: {} };
  it('raises calories and carbs, and snoozes the advice for two weeks', () => {
    const r = applyPlanAction(state, { type: 'adjustCalories', deltaKcal: 150, deltaCarbsG: 35 }, 'kcal-up', TODAY);
    expect(r.state.targets).toMatchObject({ kcal: 2950, carbs: 445 });
    expect(r.state.snoozed['kcal-up']).toBe('2027-03-31');
    expect(r.log).toContain('Raised');
    expect(state.targets.kcal).toBe(2800); // untouched
  });
  it('starts a seven-day deload and ends it', () => {
    const started = applyPlanAction(state, { type: 'startDeload', days: 7 }, 'deload', TODAY).state;
    expect(started.deload).toEqual({ from: TODAY, to: '2027-03-23' });
    expect(applyPlanAction(started, { type: 'endDeload' }, 'deload-on', TODAY).state.deload).toBeNull();
  });
  it('treats navigation as a no-op', () => {
    expect(applyPlanAction(state, { type: 'navigate', to: 'food' }, 'eat', TODAY)).toEqual({ state, log: null });
  });
  it('snoozes advice', () => {
    expect(snooze(state, 'sleep', TODAY, 7).snoozed).toEqual({ sleep: '2027-03-24' });
  });
});
