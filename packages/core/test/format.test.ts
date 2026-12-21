import { describe, expect, it } from 'vitest';
import { shortDate, signedChange } from '../src';

describe('format', () => {
  it('writes short dates', () => expect(shortDate('2026-11-02')).toBe('2 Nov'));
  it('never prints negative zero', () => {
    expect(signedChange(-0.001)).toBe('±0.00');
    expect(signedChange(0.25)).toBe('+0.25');
    expect(signedChange(-0.3, 1)).toBe('−0.3');
  });
});
