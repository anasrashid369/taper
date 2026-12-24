import { toDayKey, type DayKey } from '@taper/core';

/** "Today" in a time zone, so a 1 a.m. log in Dubai is not filed under yesterday's UTC date. */
export function todayIn(timeZone: string, now: Date = new Date()): DayKey {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return toDayKey(now);
  }
}

/** Wall-clock "HH:MM" in a time zone. */
export function timeIn(timeZone: string, now: Date = new Date()): string {
  const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
  try {
    return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(now);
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
