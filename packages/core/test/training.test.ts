import { describe, expect, it } from 'vitest';
import { estimateOneRepMax, oneRepMaxSeries, suggestNextLoad } from '../src';
import { CATALOGUE, session } from './fixtures';

const done = (w: number, r: number) => ({ weightKg: w, reps: r, done: true });

describe('estimateOneRepMax', () => {
  it('uses Epley and treats a single as the max', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(60, 10)).toBeCloseTo(80);
  });
  it('ignores sets the formula cannot judge', () => {
    expect(estimateOneRepMax(0, 5)).toBe(0);
    expect(estimateOneRepMax(50, 13)).toBe(0);
  });
});

describe('suggestNextLoad (double progression)', () => {
  const bench = CATALOGUE.get('bench')!;
  it('adds one step when every set hits the top of the range', () => {
    const s = suggestNextLoad(bench, [done(40, 10), done(40, 10), done(40, 10)], [6, 10]);
    expect(s).toMatchObject({ progress: true, nextWeightKg: 42.5 });
  });
  it('holds the weight when any set falls short', () => {
    expect(suggestNextLoad(bench, [done(40, 10), done(40, 9)], [6, 10])).toMatchObject({ progress: false, nextWeightKg: 40 });
  });
  it('needs at least two sets before progressing', () => {
    expect(suggestNextLoad(bench, [done(40, 12)], [6, 10])?.progress).toBe(false);
  });
  it('reduces assistance on assisted machines', () => {
    const s = suggestNextLoad(CATALOGUE.get('assist-pullup')!, [done(30, 10), done(30, 10)], [6, 10]);
    expect(s).toMatchObject({ progress: true, nextWeightKg: 25 });
  });
  it('adds time on timed holds', () => {
    expect(suggestNextLoad(CATALOGUE.get('plank')!, [done(0, 60), done(0, 60)], [30, 60])).toMatchObject({ nextWeightKg: null, progress: true });
  });
  it('returns null with no completed sets', () => {
    expect(suggestNextLoad(bench, [{ weightKg: 40, reps: 10, done: false }], [6, 10])).toBeNull();
  });
});

describe('oneRepMaxSeries', () => {
  it('keeps the best set per session in date order', () => {
    const series = oneRepMaxSeries([session('2027-01-08', 'bench', [[40, 8]]), session('2027-01-05', 'bench', [[40, 5], [50, 1]])], 'bench');
    expect(series.map((p) => p.date)).toEqual(['2027-01-05', '2027-01-08']);
    expect(series[0]!.e1rm).toBe(50);
  });
});
