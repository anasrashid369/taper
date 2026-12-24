import { describe, expect, it } from 'vitest';
import { addDays, type DayKey } from '@taper/core';
import { pointsIn, rangesFor, signed, summary, weightSeries } from '@/app/(app)/progress/progress-model';

const END = '2027-03-01' as DayKey;
const days = (n: number, kg = (i: number) => 70 + i * 0.02) => Array.from({ length: n }, (_, i) => ({ date: addDays(END, -(n - 1) + i), kg: kg(i) }));

describe('progress weight chart data', () => {
  it('sorts weigh-ins and gives each its 7-day average', () => {
    const s = weightSeries([...days(10)].reverse());
    expect(s.map((p) => p.date)).toEqual(days(10).map((d) => d.date));
    expect(s.at(-1)!.avg).toBeCloseTo(70.12, 2);
  });
  it('offers only the ranges shorter than the data, plus All', () => {
    expect(rangesFor(weightSeries(days(20))).map((r) => r.key)).toEqual(['all']);
    expect(rangesFor(weightSeries(days(40))).map((r) => r.key)).toEqual(['4w', 'all']);
    expect(rangesFor(weightSeries(days(70))).map((r) => r.key)).toEqual(['4w', '8w', 'all']);
  });
  it('cuts a range from the latest weigh-in back', () => {
    const p = pointsIn(weightSeries(days(70)), '4w');
    expect(p).toHaveLength(28);
    expect(p.at(-1)!.date).toBe(END);
  });
  it('summarises the change of the average, per week', () => {
    const s = summary(weightSeries(days(29, (i) => 70 + i * (0.2 / 7))))!;
    expect(s.days).toBe(22); // from the first full week of data
    expect(s.perWeek).toBeCloseTo(0.2, 2);
    expect(summary(weightSeries(days(1)))).toBeNull();
  });
  it('shows no sign on zero and a true minus on losses', () => {
    expect(signed(0.04)).toBe('0.0');
    expect(signed(-0.04)).toBe('0.0');
    expect(signed(0.4)).toBe('+0.4');
    expect(signed(-0.25, 2)).toBe('−0.25');
  });
});
