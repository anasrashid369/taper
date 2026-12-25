import { EXERCISE_BY_ID, NECK_BLOCK, suggestNextLoad, type DayKey, type Program, type ProgramExercise, type Session, type SetLog } from '@taper/core';
import type { WorkoutSetInput } from '@/server/repositories/ports';
import { MAX_SETS, repsField, weightField } from './workout-fields';

export { MAX_SETS, repsField, weightField };
const MAX_KG = 400;
const MAX_REPS = 100;
const MAX_SECONDS = 600;

export interface SheetRow {
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
}

export interface SheetExercise {
  exerciseId: string;
  position: number;
  name: string;
  sets: number;
  reps: readonly [number, number];
  note: string | null;
  timed: boolean;
  /** Label for the load column, or null when the exercise has no load (timed holds). */
  weightLabel: string | null;
  rows: SheetRow[];
  /** What was done last time, in one line, or null if never logged. */
  last: string | null;
  tip: string | null;
}

/** The exercises of a programme day, with the neck block when the day has one. Each exercise once. */
export function dayExercises(program: Program, dayId: string): ProgramExercise[] | null {
  const day = program.days[dayId];
  if (!day) return null;
  const seen = new Set<string>();
  return [...day.exercises, ...(day.neck ? NECK_BLOCK : [])].filter((e) => !seen.has(e.exerciseId) && (seen.add(e.exerciseId), true));
}

/** Sets of an exercise from the latest session before `before` that has any done set of it. */
export function previousSets(sessions: readonly Session[], exerciseId: string, before: DayKey): SetLog[] {
  for (const s of [...sessions].sort((a, b) => b.date.localeCompare(a.date))) {
    if (s.date >= before) continue;
    const sets = s.entries.find((e) => e.exerciseId === exerciseId)?.sets.filter((t) => t.done && t.reps > 0);
    if (sets?.length) return sets;
  }
  return [];
}

const kg = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/** "40 kg × 10, 10, 9", or "40 × 10, 42.5 × 8" when the load changed, or "30, 30 s" for holds. */
export function describeSets(sets: readonly SetLog[], timed: boolean): string | null {
  if (!sets.length) return null;
  if (timed) return `${sets.map((s) => s.reps).join(', ')} s`;
  const loads = new Set(sets.map((s) => s.weightKg));
  if (loads.size === 1) {
    const w = sets[0]!.weightKg;
    return `${w > 0 ? `${kg(w)} kg × ` : ''}${sets.map((s) => s.reps).join(', ')}${w > 0 ? '' : ' reps'}`;
  }
  return sets.map((s) => `${kg(s.weightKg)} × ${s.reps}`).join(', ');
}

/**
 * The logging sheet for one day: each exercise with its rows. Saved sets fill their rows;
 * otherwise the load is prefilled with the suggestion from last time and reps are left blank.
 */
export function buildSheet(program: Program, dayId: string, saved: readonly WorkoutSetInput[], sessions: readonly Session[], today: DayKey): SheetExercise[] {
  const exercises = dayExercises(program, dayId) ?? [];
  return exercises.flatMap((pe, position) => {
    const info = EXERCISE_BY_ID.get(pe.exerciseId);
    if (!info) return [];
    const timed = Boolean(info.timed);
    const mine = saved.filter((s) => s.exerciseId === pe.exerciseId);
    const before = previousSets(sessions, pe.exerciseId, today);
    const suggestion = suggestNextLoad(info, before, pe.reps);
    const prefillKg = timed ? null : (suggestion?.nextWeightKg ?? null);
    const count = Math.min(MAX_SETS, Math.max(pe.sets, ...mine.map((s) => s.setIndex + 1)));
    const rows = Array.from({ length: count }, (_, setIndex): SheetRow => {
      const s = mine.find((m) => m.setIndex === setIndex);
      if (s) return { setIndex, weightKg: timed ? null : s.weightKg || (info.bodyweight ? 0 : null), reps: s.reps > 0 ? s.reps : null };
      return { setIndex, weightKg: prefillKg, reps: null };
    });
    return [
      {
        exerciseId: pe.exerciseId,
        position,
        name: info.name,
        sets: pe.sets,
        reps: pe.reps,
        note: pe.note ?? null,
        timed,
        weightLabel: timed ? null : info.bodyweight === 'assist' ? 'Assistance, kg' : info.bodyweight === 'added' ? 'Added, kg' : 'Weight, kg',
        rows,
        last: describeSets(before, timed),
        tip: suggestion?.tip ?? null,
      },
    ];
  });
}

export type ReadRows = { ok: true; sets: Array<Omit<WorkoutSetInput, 'exerciseId' | 'position'>> } | { ok: false; error: string; field: string };

function numberIn(raw: unknown): number | null | 'bad' {
  if (raw === undefined || raw === null) return null;
  const text = String(raw).trim().replace(',', '.');
  if (text === '') return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : 'bad';
}

/**
 * Reads the rows of one exercise from a submitted form. A row with reps counts as done;
 * a blank row is kept as not done, so clearing a row clears the set.
 */
export function readRows(fields: Readonly<Record<string, unknown>>, count: number, timed: boolean): ReadRows {
  const sets: Array<Omit<WorkoutSetInput, 'exerciseId' | 'position'>> = [];
  const maxReps = timed ? MAX_SECONDS : MAX_REPS;
  for (let i = 0; i < count; i++) {
    const set = `Set ${i + 1}`;
    const w = timed ? null : numberIn(fields[weightField(i)]);
    const r = numberIn(fields[repsField(i)]);
    if (w === 'bad' || (w !== null && (w < 0 || w > MAX_KG))) return { ok: false, error: `${set}: enter a weight between 0 and ${MAX_KG} kg.`, field: weightField(i) };
    if (r === 'bad' || (r !== null && (r < 0 || r > maxReps || !Number.isInteger(r))))
      return { ok: false, error: timed ? `${set}: enter whole seconds, 0 to ${MAX_SECONDS}.` : `${set}: enter whole reps, 0 to ${MAX_REPS}.`, field: repsField(i) };
    const reps = r ?? 0;
    sets.push({ setIndex: i, weightKg: w === null ? 0 : Math.round(w * 100) / 100, reps, done: reps > 0 });
  }
  return { ok: true, sets };
}

/** How many sets of a workout have reps logged. */
export const doneCount = (sets: readonly WorkoutSetInput[]) => sets.filter((s) => s.done && s.reps > 0).length;
