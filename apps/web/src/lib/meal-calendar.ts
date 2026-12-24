import { describeItem, recipeMacros, type PlannedMeal } from '@taper/core';

/** RFC 5545 text: escape the characters calendars treat as syntax. */
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** Long lines must be folded at 75 octets, continuing with a leading space. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 75) {
    let cut = 75;
    while (Buffer.byteLength(rest.slice(0, cut)) > 75) cut--;
    parts.push(rest.slice(0, cut));
    rest = ` ${rest.slice(cut)}`;
  }
  parts.push(rest);
  return parts.join('\r\n');
}

/**
 * A calendar file with one daily repeating event per meal. Times are "floating" (no time zone),
 * so 07:30 rings at 07:30 wherever the phone is, which is what a meal reminder should do.
 */
export function mealCalendar(meals: readonly PlannedMeal[], firstDay = '20260101'): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Taper//Meal reminders//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Taper meals'];
  meals.forEach((m, i) => {
    const kcal = Math.round(recipeMacros(m.items).kcal);
    const summary = `Meal ${i + 1} of ${meals.length}: ${m.title}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:taper-meal-${m.slot}@taper.app`,
      'DTSTAMP:20260101T000000Z',
      `DTSTART:${firstDay}T${m.time.replace(':', '')}00`,
      'DURATION:PT15M',
      'RRULE:FREQ=DAILY',
      `SUMMARY:${text(summary)}`,
      `DESCRIPTION:${text(`${m.items.map(describeItem).join(', ')}. About ${kcal} kcal.`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:PT0M',
      `DESCRIPTION:${text(summary)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
