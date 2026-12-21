/** Calendar dates as ISO day keys ("2027-01-04"). All maths is in UTC so it never shifts with the user's time zone. */
export type DayKey = string;

const MS_PER_DAY = 86_400_000;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function isDayKey(value: string): value is DayKey {
  return DAY_KEY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function toUtc(key: DayKey): number {
  if (!isDayKey(key)) throw new RangeError(`Not a day key: ${key}`);
  return Date.parse(`${key}T00:00:00Z`);
}

export function toDayKey(date: Date): DayKey {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: DayKey, days: number): DayKey {
  return toDayKey(new Date(toUtc(key) + days * MS_PER_DAY));
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function diffDays(to: DayKey, from: DayKey): number {
  return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}

/** Monday of the ISO week containing `key`. */
export function mondayOf(key: DayKey): DayKey {
  const weekday = new Date(toUtc(key)).getUTCDay(); // 0 = Sunday
  return addDays(key, -((weekday + 6) % 7));
}

export function inRange(key: DayKey, from: DayKey, to: DayKey): boolean {
  return key >= from && key <= to;
}

/** Whole months between two day keys, as the plan's phase thresholds use them. */
export function monthsBetween(from: DayKey, to: DayKey): number {
  return diffDays(to, from) / 30.44;
}
