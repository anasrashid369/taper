'use server';
import { currentProgram, EXERCISE_BY_ID, PROGRAMS, type Program } from '@taper/core';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { safeAction, UserFacingError } from '@/server/actions/safe-action';
import { todaysWorkout } from './workout-data';
import { setCount } from './workout-fields';
import { dayExercises, doneCount, MAX_SETS, readRows } from './workout-model';

const day = z.object({ dayId: z.string().min(1).max(16) });
const exercise = day.extend({ exerciseId: z.string().min(1).max(64), count: z.coerce.number().int().min(1).max(MAX_SETS) }).catchall(z.unknown());

function dayOf(program: Program, dayId: string) {
  const d = program.days[dayId];
  if (!d) throw new UserFacingError('That training day is not in your current phase. Open the workout from Today.');
  return d;
}

/** Saves every row of one exercise. The workout is started on the first save. */
export const saveExerciseSets = safeAction(exercise, async (input, { user, profile, services, today }) => {
  const program = currentProgram(PROGRAMS, profile.startDate, today, profile.programOverride);
  const d = dayOf(program, input.dayId);
  const position = (dayExercises(program, input.dayId) ?? []).findIndex((e) => e.exerciseId === input.exerciseId);
  const info = EXERCISE_BY_ID.get(input.exerciseId);
  if (position < 0 || !info) throw new UserFacingError('That exercise is not on this day. Reload the page.');

  const rows = readRows(input, input.count, Boolean(info.timed));
  if (!rows.ok) return { ok: false, error: rows.error, fieldErrors: { [rows.field]: [rows.error] } };

  const done = rows.sets.filter((s) => s.done).length;
  await services.transaction(async (repos) => {
    const existing = await todaysWorkout(repos, user.id, today, input.dayId);
    if (!existing && done === 0) throw new UserFacingError('Enter the reps for at least one set.');
    const w = existing ?? (await repos.workouts.start(user.id, { date: today, title: d.title, programId: program.id, dayId: input.dayId }));
    await repos.workouts.saveSets(user.id, w.id, rows.sets.map((s) => ({ ...s, exerciseId: input.exerciseId, position })));
  });
  refresh();
  const unit = info.timed ? 'hold' : 'set';
  return { ok: true, message: done ? `Saved ${done} ${unit}${done === 1 ? '' : 's'} of ${info.name.toLowerCase()}.` : `Cleared ${info.name.toLowerCase()}.` };
});

/** Marks today's workout finished, so it counts in the plan review and the strength markers. */
export const finishWorkout = safeAction(day, async ({ dayId }, { user, services, today }) => {
  const w = await todaysWorkout(services.repos, user.id, today, dayId);
  if (!w || doneCount(w.sets) === 0) throw new UserFacingError('Save at least one set with reps before you finish.');
  if (w.endedAt) return { ok: true, message: 'Already finished. Changes you save still count.' };
  await services.repos.workouts.finish(user.id, w.id);
  refresh();
  return { ok: true, message: `Finished: ${setCount(doneCount(w.sets))} logged. Your plan review now uses them.` };
});
