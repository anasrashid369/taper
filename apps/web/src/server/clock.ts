import { toDayKey, type DayKey } from '@taper/core';

/** "Today" in a time zone, so a 1 a.m. log in Dubai is not filed under yesterday's UTC date. */
export function todayIn(timeZone: string, now: Date = new Date()): DayKey {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return toDayKey(now);
  }
}

export function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
