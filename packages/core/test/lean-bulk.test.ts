import { describe, expect, it } from 'vitest';
import {
  addDays, applyPlanAction, BULK_DAY, BULK_SHAKE, BulkRateRule, describeItem, DoctorCheckRule, FOREVER, MeasurementRule, measurementChange,
  mealSlotAt, nextMeal, PhaseUpRule, recipeMacros, reviewPlan, rulesFor, suggestsLeanBulk, targetsFor, WeightMilestoneRule, type Measurement,
} from '../src';
import { context, eating, session, TODAY, weighIns } from './fixtures';

const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id);
const me = { weightKg: 59, heightCm: 184, age: 24, sex: 'male' as const };

describe('lean-bulk targets', () => {
  it('starts about 300 kcal over maintenance with high protein', () => {
    expect(targetsFor('lean-bulk', me)).toMatchObject({ kcal: 2800, protein: 130 });
  });
  it('moves energy from fat to carbohydrate for low-fat meals', () => {
    const usual = targetsFor('lean-bulk', me);
    const light = targetsFor('lean-bulk', me, { lowFatMeals: true });
    expect(light.kcal).toBe(usual.kcal);
    expect(light.fat).toBeLessThan(usual.fat);
    expect(light.fat).toBeGreaterThanOrEqual(55);
    expect(light.carbs).toBeGreaterThan(usual.carbs);
  });
  it('suggests the track for an underweight BMI on a gaining goal only', () => {
    expect(suggestsLeanBulk('muscle', 59, 184)).toBe(true); // BMI 17.4
    expect(suggestsLeanBulk('muscle', 75, 184)).toBe(false);
    expect(suggestsLeanBulk('fat-loss', 59, 184)).toBe(false);
    expect(suggestsLeanBulk('lean-bulk', 59, 184)).toBe(false);
  });
});

describe('lean-bulk content', () => {
  it('the sample day comes to about 2,800 kcal with no fatty meal', () => {
    const meals = BULK_DAY.map((m) => recipeMacros(m.items));
    const kcal = meals.reduce((a, m) => a + m.kcal, 0);
    expect(kcal).toBeGreaterThan(2700);
    expect(kcal).toBeLessThan(2900);
    expect(Math.max(...meals.map((m) => m.fat))).toBeLessThanOrEqual(22);
    expect(BULK_DAY).toHaveLength(6);
  });
  it('the shake is about 560 kcal with little fat', () => {
    const m = recipeMacros(BULK_SHAKE.items);
    expect(m.kcal).toBeGreaterThan(540);
    expect(m.kcal).toBeLessThan(590);
    expect(m.fat).toBeLessThan(12);
  });
  it('files a log under the meal that has started and finds the next one', () => {
    expect(mealSlotAt('06:10')).toBe('breakfast');
    expect(mealSlotAt('10:30')).toBe('mid');
    expect(mealSlotAt('23:50')).toBe('night');
    expect(nextMeal('10:31').slot).toBe('lunch');
    expect(nextMeal('23:00').slot).toBe('breakfast');
  });
  it('describes recipe items in plain words', () => {
    expect(describeItem({ foodId: 'milk-lf', amount: 400 })).toBe('400 ml low-fat milk');
    expect(describeItem({ foodId: 'banana', amount: 2 })).toBe('2 bananas');
    expect(describeItem({ foodId: 'egg-white', amount: 2 })).toBe('2 egg whites');
    expect(describeItem({ foodId: 'bread', amount: 2 })).toBe('2 slices of bread');
    expect(describeItem({ foodId: 'pbutter', amount: 1 })).toBe('1 tbsp peanut butter');
    expect(describeItem({ foodId: 'daal', amount: 1 })).toBe('1 cup of daal');
    expect(describeItem({ foodId: 'chicken-curry', amount: 1 })).toBe('1 bowl of chicken curry');
  });
});

describe('BulkRateRule', () => {
  const rule = new BulkRateRule();
  const bulk = (perWeek: number, over = {}) => context({ goal: 'lean-bulk', weights: weighIns(62, perWeek, 28), foodDays: eating(2800), ...over });

  it('adds food when the 3-week gain is under 0.15 kg a week, and rechecks in 3 weeks', () => {
    const [a] = rule.evaluate(bulk(0.1));
    expect(a).toMatchObject({ id: 'kcal-up', severity: 'act', action: { action: { type: 'adjustCalories', deltaKcal: 150, recheckInDays: 21 } } });
    expect(a!.title).toContain('under the plan');
  });
  it('defers to the intake rule when the user is not eating the target', () => {
    expect(rule.evaluate(bulk(0, { foodDays: eating(2000) }))).toEqual([]);
  });
  it('trims food above 0.3 kg a week after month 2', () => {
    expect(ids(rule.evaluate(bulk(0.45)))).toEqual(['kcal-down']);
  });
  it('does not trim a fast gain in the first two months', () => {
    const [a] = rule.evaluate(bulk(0.45, { startDate: addDays(TODAY, -45) }));
    expect(a).toMatchObject({ id: 'scale-ok', severity: 'good' });
    expect(a!.title).toContain('normal for now');
  });
  it('is happy inside the band', () => {
    expect(ids(rule.evaluate(bulk(0.2)))).toEqual(['scale-ok']);
  });
  it('waits for four programme weeks and enough weigh-ins', () => {
    expect(rule.evaluate(bulk(0, { startDate: addDays(TODAY, -20) }))).toEqual([]);
    expect(rule.evaluate(context({ goal: 'lean-bulk', weights: weighIns(62, 0, 6) }))).toEqual([]);
  });
});

describe('WeightMilestoneRule', () => {
  const rule = new WeightMilestoneRule();
  it('adds food once for each 5 kg gained', () => {
    const [a] = rule.evaluate(context({ weights: weighIns(64.2, 0, 7) }));
    expect(a).toMatchObject({ id: 'bulk-5kg', severity: 'act', action: { action: { deltaKcal: 150, once: true } } });
    expect(ids(rule.evaluate(context({ weights: weighIns(69.5, 0, 7) })))).toEqual(['bulk-10kg']);
  });
  it('is quiet under 5 kg or without a start weight', () => {
    expect(rule.evaluate(context({ weights: weighIns(63.5, 0, 7) }))).toEqual([]);
    expect(rule.evaluate(context({ weights: weighIns(70, 0, 7), startWeightKg: null }))).toEqual([]);
  });
  it('never returns once applied', () => {
    const state = { targets: { kcal: 2800, protein: 130, fat: 78, carbs: 394, kcalStep: 150 }, deload: null, snoozed: {} };
    const [a] = rule.evaluate(context({ weights: weighIns(64.2, 0, 7) }));
    const { state: next } = applyPlanAction(state, a!.action!.action, a!.id, TODAY);
    expect(next.snoozed['bulk-5kg']).toBe(FOREVER);
    expect(reviewPlan(context({ goal: 'lean-bulk', weights: weighIns(64.2, 0, 7), snoozed: next.snoozed })).map((x) => x.id)).not.toContain('bulk-5kg');
  });
});

describe('DoctorCheckRule', () => {
  const rule = new DoctorCheckRule();
  it('suggests a check-up after 8 flat weeks on target food', () => {
    const [a] = rule.evaluate(context({ weights: weighIns(60, 0, 63), foodDays: eating(2800) }));
    expect(a).toMatchObject({ id: 'doctor-check', severity: 'watch' });
    expect(a!.body).toContain('thyroid');
  });
  it('blames the food first when intake is low or unknown', () => {
    expect(rule.evaluate(context({ weights: weighIns(60, 0, 63), foodDays: eating(2000) }))).toEqual([]);
    expect(rule.evaluate(context({ weights: weighIns(60, 0, 63) }))).toEqual([]);
  });
  it('is quiet when the scale moves', () => {
    expect(rule.evaluate(context({ weights: weighIns(60, 0.15, 63), foodDays: eating(2800) }))).toEqual([]);
  });
});

describe('PhaseUpRule', () => {
  const rule = new PhaseUpRule();
  const start = '2026-12-01'; // 3.5 months before TODAY
  const stalled = (id: string, kg: number) => Array.from({ length: 6 }, (_, i) => session(addDays(TODAY, -40 + i * 7), id, [[kg, 5], [kg, 5]]));

  it('moves to Phase 2 when main lifts stall and the markers are reached', () => {
    const [a] = rule.evaluate(context({ startDate: start, foodDays: eating(2800), sessions: [...stalled('bench', 57.5), ...stalled('squat', 80)] }));
    expect(a).toMatchObject({ id: 'phase-up', severity: 'act', action: { action: { type: 'setPhase', phase: 2 } } });
    expect(a!.body).toContain('2 of 3');
  });
  it('only watches when the markers are far off', () => {
    const [a] = rule.evaluate(context({ startDate: start, sessions: [...stalled('bench', 35), ...stalled('squat', 40)] }));
    expect(a).toMatchObject({ id: 'phase-up', severity: 'watch' });
    expect(a!.action).toBeUndefined();
  });
  it('blames the food when the user is under-eating', () => {
    expect(rule.evaluate(context({ startDate: start, foodDays: eating(2000), sessions: [...stalled('bench', 57.5), ...stalled('squat', 80)] }))).toEqual([]);
  });
  it('is quiet before month 3 and after Phase 1', () => {
    const sessions = [...stalled('bench', 57.5), ...stalled('squat', 80)];
    expect(rule.evaluate(context({ sessions }))).toEqual([]); // month 2.4
    expect(rule.evaluate(context({ startDate: start, sessions, phase: 2 }))).toEqual([]);
  });
  it('switches the phase when applied', () => {
    const state = { targets: { kcal: 2800, protein: 130, fat: 78, carbs: 394, kcalStep: 150 }, deload: null, snoozed: {} };
    expect(applyPlanAction(state, { type: 'setPhase', phase: 2 }, 'phase-up', TODAY)).toMatchObject({ state: { programOverride: 2 }, log: 'Moved to Phase 2.' });
  });
});

describe('MeasurementRule', () => {
  const m = (ago: number, cm: Measurement['cm']): Measurement => ({ date: addDays(TODAY, -ago), cm });
  const remind = new MeasurementRule({ remind: true, trimKcal: 200 });

  it('asks for a first check, then every four weeks', () => {
    expect(ids(remind.evaluate(context()))).toEqual(['measure-due']);
    expect(remind.evaluate(context({ measurements: [m(10, { waist: 72 })] }))).toEqual([]);
    expect(ids(remind.evaluate(context({ measurements: [m(30, { waist: 72 })] })))).toEqual(['measure-due']);
    expect(new MeasurementRule().evaluate(context())).toEqual([]);
  });
  it('cuts 200 kcal when the waist outgrows chest and arms', () => {
    const [a] = remind.evaluate(context({ measurements: [m(30, { waist: 72, chest: 88, arm: 27 }), m(2, { waist: 74, chest: 88.5, arm: 27.3 })] }));
    expect(a).toMatchObject({ id: 'waist-fast', severity: 'act', action: { action: { deltaKcal: -200 } } });
    expect(a!.body).toContain('waist +2.0 cm');
  });
  it('confirms muscle when chest and arms lead', () => {
    expect(ids(remind.evaluate(context({ measurements: [m(30, { waist: 72, chest: 88, arm: 27 }), m(2, { waist: 72.4, chest: 90, arm: 28 })] })))).toEqual(['tape-ok']);
  });
  it('ignores the waist while cutting, stale comparisons and checks too close together', () => {
    const grow = [m(30, { waist: 72, chest: 88, arm: 27 }), m(2, { waist: 74, chest: 88, arm: 27 })];
    expect(remind.evaluate(context({ goal: 'fat-loss', measurements: grow }))).toEqual([]);
    expect(remind.evaluate(context({ measurements: [m(50, { waist: 72, chest: 88, arm: 27 }), m(20, { waist: 74, chest: 88, arm: 27 })] }))).toEqual([]);
    expect(measurementChange([m(10, { waist: 72 }), m(2, { waist: 74 })])).toBeNull();
  });
});

describe('goal rule sets', () => {
  it('the lean-bulk track swaps the general scale rule for its own', () => {
    expect(ids(rulesFor('lean-bulk'))).toContain('bulk-rate');
    expect(ids(rulesFor('lean-bulk'))).not.toContain('scale-trend');
    expect(ids(rulesFor('fat-loss'))).not.toContain('phase-up');
  });
  it('reviewPlan picks the rules from the goal', () => {
    const ctx = context({ goal: 'lean-bulk', weights: weighIns(62, 0.1, 28), foodDays: eating(2800), measurements: [{ date: TODAY, cm: { waist: 72 } }] });
    const kcalUp = reviewPlan(ctx).find((a) => a.id === 'kcal-up');
    expect(kcalUp!.title).toContain('under the plan');
    // The general rule has a 0.07 kg tolerance, so 0.1 kg a week passes there; the bulk plan acts on it.
    expect(reviewPlan({ ...ctx, goal: 'muscle' }).map((a) => a.id)).toContain('scale-ok');
  });
});
