import { intake } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { thousands } from '../../util/format';
import { GOAL_INFO } from '../../domain/goals';

/** Eating well under target explains most stalled progress, whatever the goal, so it is checked first. */
export class IntakeRule implements Rule {
  readonly id = 'intake';

  evaluate(ctx: PlanContext): Advice[] {
    const s = intake(ctx);
    if (!s) return [];
    const { kcal, protein } = ctx.targets;
    if (s.underEating) {
      return [{
        id: 'eat',
        severity: 'act',
        title: `You are eating ${thousands(kcal - s.avgKcal)} kcal under target`,
        body:
          GOAL_INFO[ctx.goal].direction < 0
            ? `On ${s.days} logged days you averaged ${thousands(s.avgKcal)} of ${thousands(kcal)} kcal. Cutting harder than planned costs muscle, sleep and training quality. Eat closer to the target: it already includes your deficit.`
            : `On ${s.days} logged days you averaged ${thousands(s.avgKcal)} of ${thousands(kcal)} kcal. Stalled progress usually means this, not a slow metabolism. Add an easy meal (a banana, milk and oats shake is about 565 kcal) before changing the target.`,
        action: { label: 'Open food log', action: { type: 'navigate', to: 'food' } },
      }];
    }
    if (s.avgProtein < protein * ctx.thresholds.underProteinRatio) {
      return [{
        id: 'protein',
        severity: 'watch',
        title: `Protein averages ${Math.round(s.avgProtein)} g`,
        body: `Your target is ${protein} g, so you are at ${Math.round((s.avgProtein / protein) * 100)}% of it on logged days. Eggs, chicken, daal, yoghurt and milk close the gap cheaply.`,
        action: { label: 'Open food log', action: { type: 'navigate', to: 'food' } },
      }];
    }
    return [];
  }
}
