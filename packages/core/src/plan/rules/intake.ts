import { intake } from '../signals';
import type { Advice, PlanContext, Rule } from '../types';
import { thousands } from '../../util/format';

/** Under-eating is the usual reason a skinny lifter's scale stays flat, so it is checked first. */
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
        body: `On ${s.days} logged days you averaged ${thousands(s.avgKcal)} of ${thousands(kcal)} kcal. A flat scale usually means this, not a slow metabolism. Add a liquid meal (a banana, milk and oats shake is about 565 kcal) before changing the target.`,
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
