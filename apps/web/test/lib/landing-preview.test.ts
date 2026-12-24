import { averageWeight, GOALS } from '@taper/core';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_DAYS, EXAMPLES, exampleWeights, ratesFor } from '@/app/_landing/example';
import { buildPreview, previewAt } from '@/app/_landing/preview-data';

describe('landing preview', () => {
  const preview = buildPreview();

  it('covers every goal with its own range, starting inside it', () => {
    expect(preview.map((p) => p.goal)).toEqual([...GOALS]);
    for (const p of preview) {
      expect(p.points.length).toBeGreaterThan(8);
      expect(p.points[0]!.rate).toBe(p.min);
      expect(p.points.at(-1)!.rate).toBe(p.max);
      expect(p.points.some((x) => x.rate === p.start)).toBe(true);
    }
  });

  it('the weekly wobble cancels out, so the 7-day averages move at exactly the chosen rate', () => {
    const w = exampleWeights(75, 0.2)
      .map((kg, d) => ({ date: `2026-01-${String(d + 1).padStart(2, '0')}`, kg }))
      .slice(0, 28);
    const a = averageWeight(w, '2026-01-28')!;
    const b = averageWeight(w, '2026-01-14')!;
    expect((a - b) / 2).toBeCloseTo(0.2, 10);
  });

  it.each(GOALS)('%s: the real rules say raise below the band, change nothing inside it and trim above it', (goal) => {
    const p = preview.find((x) => x.goal === goal)!;
    const band = p.points[0]!.band;
    const inside = Math.round(((band[0] + band[1]) / 2) * 20) / 20;

    expect(previewAt(goal, p.min).deltaKcal).toBeGreaterThan(0);
    expect(previewAt(goal, inside)).toMatchObject({ severity: 'good', deltaKcal: 0 });
    expect(previewAt(goal, p.max).deltaKcal).toBeLessThan(0);
  });

  it('marks one unbroken on-plan zone, which holds the target range', () => {
    for (const p of preview) {
      const inZone = p.points.filter((x) => x.rate >= p.onPlan[0] && x.rate <= p.onPlan[1]);
      expect(inZone.every((x) => x.severity === 'good'), p.goal).toBe(true);
      expect(p.points.filter((x) => x.severity === 'good')).toHaveLength(inZone.length);
      expect(p.onPlan[0], p.goal).toBeLessThanOrEqual(p.target[0] + 1e-9);
      expect(p.onPlan[1], p.goal).toBeGreaterThanOrEqual(p.target[1] - 0.05);
    }
  });

  it('never shows a signed zero or a move from a weight to itself', () => {
    for (const p of preview)
      for (const x of p.points) {
        expect(`${x.title} ${x.body}`).not.toMatch(/[+−-]0\.00 kg|from (\d+(?:\.\d+)?) to \1 kg/);
      }
  });

  it('opens on a rate the rules act on, so the first thing a visitor sees is real advice', () => {
    for (const p of preview) expect(p.points.find((x) => x.rate === p.start)!.deltaKcal, p.goal).not.toBe(0);
  });

  it('has enough weigh-ins for the rules to run', () => {
    for (const g of GOALS) expect(ratesFor(EXAMPLES[g]).length).toBeGreaterThan(0);
    expect(exampleWeights(70, 0)).toHaveLength(EXAMPLE_DAYS + 1);
  });
});
