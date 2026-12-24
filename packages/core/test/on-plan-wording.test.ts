import { describe, expect, it } from 'vitest';
import { BulkRateRule, ScaleTrendRule, type Goal } from '../src';
import { context, eating, weighIns } from './fixtures';

/** The weekly rate the title prints, e.g. "Scale is on plan: +0.32 kg a week". */
const shownRate = (title: string) => Number(/([+-]?\d+\.\d\d) kg a week/.exec(title)![1]!.replace('+', ''));

/** The range the body quotes, as [low, high] in signed kg a week. */
function quotedBand(body: string): [number, number] {
  const loss = /a loss of (\d+\.\d\d)-(\d+\.\d\d) kg a week/.exec(body);
  if (loss) return [-Number(loss[2]), -Number(loss[1])];
  const either = /within (\d+\.\d\d) kg a week either way/.exec(body);
  if (either) return [-Number(either[1]), Number(either[1])];
  const gain = /(\d+\.\d\d)-(\d+\.\d\d) kg a week/.exec(body)!;
  return [Number(gain[1]), Number(gain[2])];
}

const rates = Array.from({ length: 251 }, (_, i) => Math.round((i - 150) * 1) / 100); // -1.50 to +1.00

/** Every "no change" message either says the rate is inside the quoted range, and it is, or says which side it is on. */
function checkOnPlan(advice: { id: string; title: string; body: string }[], direction: number) {
  const ok = advice.find((a) => a.id === 'scale-ok');
  if (!ok || ok.title.includes('normal for now')) return 0;
  const shown = shownRate(ok.title);
  const [low, high] = quotedBand(ok.body);
  const inside = shown >= low && shown <= high;
  expect(ok.body).not.toContain('expected range');
  if (inside) {
    expect(ok.body, `${shown} ${ok.body}`).toContain('inside that range');
  } else {
    expect(ok.body, `${shown} ${ok.body}`).not.toContain('inside');
    const faster = direction > 0 ? shown > high : shown < low;
    const word = direction === 0 ? (shown > high ? 'above that range' : 'below that range') : faster ? 'faster than that' : 'slower than that';
    expect(ok.body, `${shown} ${ok.body}`).toContain(`a little ${word}`);
  }
  return inside ? 1 : 2;
}

describe('on-plan wording', () => {
  const goals: [Goal, number, number][] = [['muscle', 62, 1], ['strength', 75, 1], ['fat-loss', 90, -1], ['fitness', 75, 0]];
  it.each(goals)('%s: never calls a rate inside the range when it is not', (goal, kg, direction) => {
    const seen = new Set<number>();
    for (const r of rates) seen.add(checkOnPlan(new ScaleTrendRule().evaluate(context({ goal, weights: weighIns(kg, r), foodDays: eating(2800) })), direction));
    // The sweep reaches both kinds of message, so the test is not passing vacuously.
    expect(seen).toContain(1);
    expect(seen).toContain(2);
  });
  it('lean-bulk: says when a gain is above the band it still accepts', () => {
    const seen = new Set<number>();
    for (const r of rates) seen.add(checkOnPlan(new BulkRateRule().evaluate(context({ goal: 'lean-bulk', weights: weighIns(62, r, 28), foodDays: eating(2800) })), 1));
    expect(seen).toContain(1);
    expect(seen).toContain(2);
  });
  it('reads as one sentence for the example in the brief', () => {
    const [a] = new ScaleTrendRule().evaluate(context({ weights: weighIns(62, 0.3), foodDays: eating(2800) }));
    expect(a!.body).toContain('The plan expects 0.15-0.25 kg a week. This is a little faster than that, but close enough that nothing needs changing.');
  });
});
