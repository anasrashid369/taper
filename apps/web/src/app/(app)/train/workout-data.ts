import 'server-only';
import type { DayKey } from '@taper/core';
import type { Repositories } from '@/server/repositories/ports';

/** Today's workout for a programme day, if one was started. */
export async function todaysWorkout(repos: Repositories, userId: string, today: DayKey, dayId: string) {
  const recent = await repos.workouts.recent(userId, 10);
  return recent.find((w) => w.date === today && w.dayId === dayId) ?? null;
}
