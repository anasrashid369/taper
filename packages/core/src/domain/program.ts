import { monthsBetween, type DayKey } from './dates';
import type { Program, ProgramDay } from './types';

/** The phase a lifter is in after `months` of training (the last phase never ends). */
export function programForMonths(programs: readonly Program[], months: number): Program {
  const found = programs.find((p) => months >= p.months[0] && months < p.months[1]) ?? programs.at(-1);
  if (!found) throw new Error('No programmes defined');
  return found;
}

export function currentProgram(programs: readonly Program[], startDate: DayKey | null, today: DayKey, override?: number | null): Program {
  if (override) {
    const chosen = programs.find((p) => p.id === override);
    if (chosen) return chosen;
  }
  const months = startDate && today >= startDate ? monthsBetween(startDate, today) : 0;
  return programForMonths(programs, months);
}

/** The planned training day for a date, or null on a rest day. */
export function plannedDay(program: Program, date: DayKey): (ProgramDay & { id: string }) | null {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const id = program.weekdays[String(weekday)];
  const day = id ? program.days[id] : undefined;
  return id && day ? { id, ...day } : null;
}

export const sessionsPerWeek = (program: Program): number => Object.keys(program.weekdays).length;

/** Rep range per exercise across a programme (the widest range wins if an exercise appears twice). */
export function repRangesOf(program: Program): Map<string, readonly [number, number]> {
  const out = new Map<string, readonly [number, number]>();
  for (const day of Object.values(program.days)) {
    for (const e of day.exercises) {
      const prev = out.get(e.exerciseId);
      out.set(e.exerciseId, prev ? [Math.min(prev[0], e.reps[0]), Math.max(prev[1], e.reps[1])] : e.reps);
    }
  }
  return out;
}
