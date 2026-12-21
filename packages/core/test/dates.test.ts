import { describe, expect, it } from 'vitest';
import { addDays, diffDays, isDayKey, mondayOf } from '../src';

describe('dates', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('counts days between keys', () => {
    expect(diffDays('2027-01-11', '2027-01-04')).toBe(7);
    expect(diffDays('2027-01-04', '2027-01-11')).toBe(-7);
  });
  it('finds the Monday of a week, Sunday included', () => {
    expect(mondayOf('2027-01-04')).toBe('2027-01-04');
    expect(mondayOf('2027-01-10')).toBe('2027-01-04');
  });
  it('rejects malformed keys', () => {
    expect(isDayKey('2027-02-30x')).toBe(false);
    expect(() => addDays('nope', 1)).toThrow(RangeError);
  });
});
