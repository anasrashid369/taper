import { describe, expect, it } from 'vitest';
import { BULK_DAY } from '@taper/core';
import { mealCalendar } from '@/lib/meal-calendar';

describe('mealCalendar', () => {
  const ics = mealCalendar(BULK_DAY);
  const unfolded = ics.replace(/\r\n /g, '');

  it('has one daily event with an alarm per meal', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(unfolded.match(/BEGIN:VEVENT/g)).toHaveLength(6);
    expect(unfolded.match(/RRULE:FREQ=DAILY/g)).toHaveLength(6);
    expect(unfolded.match(/BEGIN:VALARM/g)).toHaveLength(6);
  });
  it('uses floating local times', () => {
    expect(unfolded).toContain('DTSTART:20260101T073000\r\n');
    expect(unfolded).toContain('DTSTART:20260101T223000\r\n');
  });
  it('escapes commas and folds long lines at 75 octets', () => {
    expect(unfolded).toContain('SUMMARY:Meal 1 of 6: Omelette\\, rotis and milk');
    for (const line of ics.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
});
