import { addDays } from '../../domain/dates';
import type { Advice, PlanContext, Rule } from '../types';
import { fixed, shortDate } from '../../util/format';

/** Summarises the Form Coach: the most common fault, or a rising score. */
export class FormRule implements Rule {
  readonly id = 'form';

  constructor(private readonly windowDays = 45) {}

  evaluate(ctx: PlanContext): Advice[] {
    const from = addDays(ctx.today, -this.windowDays);
    const sets = ctx.formSets.filter((s) => s.date >= from && s.reps > 0).sort((a, b) => a.date.localeCompare(b.date));
    if (!sets.length) return [];
    const avg = mean(sets.map((s) => s.score));

    const counts = new Map<string, { n: number; message: string }>();
    for (const s of sets) {
      if (!s.topFault) continue;
      const c = counts.get(s.topFault.id) ?? { n: 0, message: s.topFault.message };
      c.n++;
      counts.set(s.topFault.id, c);
    }
    const top = [...counts.values()].sort((a, b) => b.n - a.n)[0];
    if (top && top.n >= 2) {
      return [{
        id: 'form',
        severity: 'watch',
        title: `Most common form fault: ${top.message.split('.')[0]!.toLowerCase()}`,
        body: `It came up in ${top.n} of ${sets.length} checked sets (average score ${Math.round(avg)}). Film your next set of that lift.`,
        action: { label: 'Film a set', action: { type: 'navigate', to: 'coach' } },
      }];
    }
    if (sets.length >= 4) {
      const half = sets.length >> 1;
      const delta = Math.round(mean(sets.slice(half).map((s) => s.score)) - mean(sets.slice(0, half).map((s) => s.score)));
      if (delta >= 5) {
        return [{ id: 'form-up', severity: 'good', title: `Form scores are up ${delta} points`, body: `Average ${Math.round(avg)} over ${sets.length} checked sets. The lifts are getting cleaner.` }];
      }
    }
    return [];
  }
}

/** Tracks the two posture goals: less forward head, and a wider shoulder-to-hip ratio (upper-body shape). */
export class PostureRule implements Rule {
  readonly id = 'posture';

  evaluate(ctx: PlanContext): Advice[] {
    const out: Advice[] = [];
    const sorted = [...ctx.posture].sort((a, b) => a.date.localeCompare(b.date));

    const side = sorted.filter((p) => p.view === 'side' && p.forwardHeadDeg !== undefined);
    const firstSide = side[0];
    const lastSide = side.at(-1);
    if (firstSide && lastSide && side.length >= 2) {
      const gain = firstSide.forwardHeadDeg! - lastSide.forwardHeadDeg!;
      if (gain >= ctx.thresholds.postureGainDeg) {
        out.push({ id: 'posture-up', severity: 'good', title: `Forward head improved by ${fixed(gain, 0)}°`, body: `From ${fixed(firstSide.forwardHeadDeg!, 0)}° to ${fixed(lastSide.forwardHeadDeg!, 0)}° since ${shortDate(firstSide.date)}. Keep up the chin tucks.` });
      } else if (gain <= -ctx.thresholds.postureGainDeg) {
        out.push({ id: 'posture-down', severity: 'watch', title: `Forward head is ${fixed(-gain, 0)}° worse`, body: `It was ${fixed(firstSide.forwardHeadDeg!, 0)}° on ${shortDate(firstSide.date)} and is ${fixed(lastSide.forwardHeadDeg!, 0)}° now. Add two sets of chin tucks and face pulls on upper days.`, action: { label: 'Check posture', action: { type: 'navigate', to: 'posture' } } });
      }
    }

    const front = sorted.filter((p) => p.view === 'front' && p.shoulderHipRatio !== undefined);
    const firstFront = front[0];
    const lastFront = front.at(-1);
    if (firstFront && lastFront && front.length >= 2) {
      const gain = lastFront.shoulderHipRatio! - firstFront.shoulderHipRatio!;
      if (gain >= ctx.thresholds.taperGain) {
        out.push({ id: 'taper-up', severity: 'good', title: `Shoulder-to-hip ratio up to ${lastFront.shoulderHipRatio!.toFixed(2)}`, body: `Shoulders are wider relative to hips than on ${shortDate(firstFront.date)} (${firstFront.shoulderHipRatio!.toFixed(2)}). The lat and side-delt work is showing.` });
      }
    }
    return out;
  }
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
