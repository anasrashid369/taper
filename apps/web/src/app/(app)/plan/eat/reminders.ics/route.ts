import { BULK_DAY } from '@taper/core';
import { mealCalendar } from '@/lib/meal-calendar';

/** The same for everyone, so it is built once at build time. */
export function GET() {
  return new Response(mealCalendar(BULK_DAY), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="taper-meals.ics"',
    },
  });
}
