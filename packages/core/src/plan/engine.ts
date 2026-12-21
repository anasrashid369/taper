import { addDays, type DayKey } from '../domain/dates';
import type { Deload, Targets } from '../domain/types';
import { hasStarted } from './signals';
import { IntakeRule } from './rules/intake';
import { ScaleTrendRule } from './rules/scale-trend';
import { DeloadRule } from './rules/deload';
import { LoadProgressionRule } from './rules/load-progression';
import { ConsistencyRule, VolumeRule } from './rules/consistency';
import { SleepRule } from './rules/recovery';
import { FormRule, PostureRule } from './rules/form-posture';
import type { Advice, PlanAction, PlanContext, Rule, Severity } from './types';

export const DEFAULT_RULES: readonly Rule[] = [
  new IntakeRule(),
  new ScaleTrendRule(),
  new DeloadRule(),
  new LoadProgressionRule(),
  new ConsistencyRule(),
  new VolumeRule(),
  new SleepRule(),
  new FormRule(),
  new PostureRule(),
];

const ORDER: Record<Severity, number> = { act: 0, watch: 1, good: 2 };

/**
 * Runs every rule over the logs and returns advice, most urgent first.
 * Pass your own rule list to add, remove or swap checks without touching this function.
 */
export function reviewPlan(ctx: PlanContext, rules: readonly Rule[] = DEFAULT_RULES): Advice[] {
  const seen = new Set<string>();
  const items = rules
    .flatMap((r) => r.evaluate(ctx))
    .filter((a) => !(ctx.snoozed[a.id] && ctx.snoozed[a.id]! >= ctx.today))
    .filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)))
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

  if (items.length) return items;
  const started = hasStarted(ctx);
  return [{
    id: 'quiet',
    severity: 'good',
    title: started ? 'Nothing needs changing' : 'Nothing to review yet',
    body: started
      ? 'Keep logging weight, food and sessions. The review reads them and speaks up when something drifts.'
      : 'Once your programme starts and you log a few weeks of weight, food and training, this tells you when to add calories, take a deload week or add weight to a lift.',
  }];
}

/** Advice that wants the user's attention (badge count). */
export const needsAttention = (advice: readonly Advice[]): number => advice.filter((a) => a.severity !== 'good').length;

export interface PlanState {
  targets: Targets;
  deload: Deload | null;
  snoozed: Record<string, DayKey>;
}

export interface ActionResult {
  state: PlanState;
  /** A sentence for the coach's change log, or null when nothing worth logging happened. */
  log: string | null;
}

/** Applies a tapped action. Pure: returns the new state and leaves the old one untouched. */
export function applyPlanAction(state: PlanState, action: PlanAction, adviceId: string, today: DayKey, snoozeDays = 14): ActionResult {
  switch (action.type) {
    case 'adjustCalories': {
      const targets = { ...state.targets, kcal: state.targets.kcal + action.deltaKcal, carbs: Math.max(0, state.targets.carbs + action.deltaCarbsG) };
      const verb = action.deltaKcal > 0 ? 'Raised' : 'Lowered';
      return {
        state: { ...state, targets, snoozed: { ...state.snoozed, [adviceId]: addDays(today, snoozeDays) } },
        log: `${verb} the calorie target to ${targets.kcal} kcal.`,
      };
    }
    case 'startDeload':
      return { state: { ...state, deload: { from: today, to: addDays(today, action.days - 1) } }, log: `Deload week started on ${today}.` };
    case 'endDeload':
      return { state: { ...state, deload: null }, log: 'Deload week ended.' };
    case 'navigate':
      return { state, log: null };
  }
}

/** Hides one piece of advice for a while. */
export function snooze(state: PlanState, adviceId: string, today: DayKey, days: number): PlanState {
  return { ...state, snoozed: { ...state.snoozed, [adviceId]: addDays(today, days) } };
}
