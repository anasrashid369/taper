import { describe, expect, it } from 'vitest';
import { isTimeZone, todayIn } from '@/server/clock';

describe('todayIn', () => {
  const lateUtc = new Date('2027-01-04T21:30:00Z');
  it('uses the user\'s calendar day', () => {
    expect(todayIn('Asia/Dubai', lateUtc)).toBe('2027-01-05');
    expect(todayIn('America/New_York', lateUtc)).toBe('2027-01-04');
  });
  it('falls back to UTC for unknown zones', () => {
    expect(todayIn('Mars/Base', lateUtc)).toBe('2027-01-04');
    expect(isTimeZone('Mars/Base')).toBe(false);
  });
});
