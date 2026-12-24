import 'server-only';
import {
  addDays,
  DEFAULT_SET_TARGETS,
  DEFAULT_THRESHOLDS,
  GOAL_INFO,
  GOALS,
  monthsBetween,
  reviewPlan,
  targetsFor,
  type Advice,
  type DayKey,
  type Goal,
  type PlanContext,
  type Severity,
} from '@taper/core';
import { EXAMPLE_DAYS, EXAMPLES, exampleWeights, ratesFor } from './example';

/*
 * The landing preview's numbers, made by running Taper's real rules over the example weigh-ins
 * for every slider position. It runs on the server when the page is built, so visitors download
 * a small table of results instead of the coaching package.
 */

/** Any fixed day works: the rules only look at days relative to it. */
const TODAY: DayKey = '2026-03-02';
/** The calorie step a new account starts with (the profile column's default). */
const KCAL_STEP = 150;
/** Advice that comes from reading the scale. Other rules (training, sleep) have nothing to say about this example. */
const SCALE_ADVICE = new Set(['kcal-up', 'kcal-down', 'scale-ok']);

export interface PreviewPoint {
  /** kg a week, as on the slider. */
  rate: number;
  severity: Severity;
  title: string;
  body: string;
  /** The calorie change the rule offers, or 0 when it says change nothing. */
  deltaKcal: number;
  /** The healthy band the rule compared against, kg a week. */
  band: readonly [number, number];
}

export interface PreviewGoal {
  goal: Goal;
  label: string;
  who: string;
  startKg: number;
  kcal: number;
  min: number;
  max: number;
  start: number;
  points: PreviewPoint[];
}

/** Runs the rules for one goal at one weekly rate. */
export function previewAt(goal: Goal, rate: number): PreviewPoint {
  const e = EXAMPLES[goal];
  const start = addDays(TODAY, -EXAMPLE_DAYS);
  const targets = { ...targetsFor(goal, e.body), kcalStep: KCAL_STEP };
  const weights = exampleWeights(e.body.weightKg, rate).map((kg, d) => ({ date: addDays(start, d), kg }));
  // Two weeks of food logged at the target, so the rules read the scale rather than asking for food logs.
  const foodDays = Array.from({ length: 14 }, (_, i) => ({
    date: addDays(TODAY, -14 + i),
    totals: { kcal: targets.kcal, protein: targets.protein, fat: targets.fat, carbs: targets.carbs },
  }));

  const ctx: PlanContext = {
    today: TODAY,
    goal,
    startWeightKg: e.body.weightKg,
    measurements: [],
    startDate: start,
    phase: 1,
    plannedSessionsPerWeek: 4,
    targets,
    sessions: [],
    weights,
    foodDays,
    sleep: [],
    formSets: [],
    posture: [],
    deload: null,
    catalogue: new Map(),
    keyLifts: [],
    repRanges: new Map(),
    setTargets: DEFAULT_SET_TARGETS,
    thresholds: DEFAULT_THRESHOLDS,
    snoozed: {},
  };

  const advice: Advice | undefined = reviewPlan(ctx).find((a) => SCALE_ADVICE.has(a.id));
  if (!advice) throw new Error(`No scale advice for ${goal} at ${rate} kg a week: the example no longer meets the rules' minimums`);
  const action = advice.action?.action;
  const now = weights.at(-1)!.kg;
  return {
    rate,
    severity: advice.severity,
    title: advice.title,
    body: advice.body,
    deltaKcal: action?.type === 'adjustCalories' ? action.deltaKcal : 0,
    band: GOAL_INFO[goal].rateBand(monthsBetween(start, TODAY), now),
  };
}

export function buildPreview(): PreviewGoal[] {
  return GOALS.map((goal) => {
    const e = EXAMPLES[goal];
    return {
      goal,
      label: GOAL_INFO[goal].label,
      who: e.who,
      startKg: e.body.weightKg,
      kcal: targetsFor(goal, e.body).kcal,
      min: e.min,
      max: e.max,
      start: e.start,
      points: ratesFor(e).map((r) => previewAt(goal, r)),
    };
  });
}
