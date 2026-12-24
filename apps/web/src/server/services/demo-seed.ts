import { addDays, FOODS, macrosFor, mondayOf, plannedDay, PROGRAMS, type DayKey } from '@taper/core';
import type { NewFoodEntry, Repositories, WorkoutSetInput } from '../repositories/ports';

/** Small deterministic PRNG so every demo account tells the same story. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const MEALS: Array<[slot: string, foodId: string, amount: number]> = [
  ['breakfast', 'oats', 80], ['breakfast', 'milk-full', 250], ['breakfast', 'banana', 1],
  ['mid', 'egg', 3], ['mid', 'roti', 1],
  ['lunch', 'rice', 250], ['lunch', 'chicken-breast', 150], ['lunch', 'daal', 1],
  ['snack', 'pbutter', 2], ['snack', 'roti', 2],
  ['dinner', 'roti', 2], ['dinner', 'chicken-breast', 120], ['dinner', 'dahi', 150],
  ['night', 'milk-full', 250], ['night', 'dates', 4],
];

/** Weights each exercise starts at, then how often (in sessions) it earns a step. */
const START_KG: Record<string, number> = {
  bench: 30, 'lat-pulldown': 30, 'incline-db-press': 10, 'cable-row': 30, 'db-curl': 6, pushdown: 15, 'assisted-pullup': 40,
  goblet: 12, rdl: 30, 'leg-curl': 20, calf: 30, 'db-press': 8, 'neutral-pulldown': 30, lateral: 4, 'one-arm-row': 14,
  'cable-fly': 7.5, hammer: 6, 'overhead-ext': 10, 'face-pull': 10, 'leg-press': 60, 'hip-thrust': 30, lunge: 6, 'leg-ext': 20,
};

/**
 * Fills a new demo account with eight weeks of plausible history, chosen so the plan review has
 * something to say: a flat scale on target intake, a stalled bench, one lift ready to progress,
 * short sleep, a recurring squat fault, improving posture and a tape check that says the gain is muscle.
 */
export async function seedDemo(repos: Repositories, userId: string, today: DayKey): Promise<boolean> {
  // Two requests can arrive at once for a brand-new demo user (page + prefetch). Only one seeds.
  if (!(await repos.profiles.claimOnboarding(userId))) return false;
  const rand = rng(42);
  const start = addDays(mondayOf(today), -56);
  await repos.profiles.update(userId, { goal: 'lean-bulk', sex: 'male', birthYear: Number(today.slice(0, 4)) - 24, startDate: start, heightCm: 184, startWeightKg: 59, goalWeightKg: 68, onboarded: true });

  // Weight: +0.22 kg/week for five weeks, then flat (the "raise calories" story).
  const weights = [];
  for (let d = 0; addDays(start, d) <= today; d++) {
    const trend = 59 + Math.min(d, 35) * (0.22 / 7);
    weights.push({ date: addDays(start, d), kg: Math.round((trend + (rand() - 0.5) * 0.5) * 10) / 10 });
  }
  await repos.body.logWeights(userId, weights);

  // Food: the last ten days, close to the 2,800 kcal target.
  const food = new Map(FOODS.map((f) => [f.id, f]));
  const entries: NewFoodEntry[] = [];
  for (let i = 1; i <= 10; i++) {
    const date = addDays(today, -i);
    for (const [slot, id, amount] of MEALS) {
      const f = food.get(id);
      if (!f) throw new Error(`Demo menu uses unknown food ${id}`);
      if (slot === 'night' && rand() < 0.25) continue;
      const m = macrosFor(f, amount);
      entries.push({ date, slot, name: f.name, foodId: f.id, amount, unit: f.unit, ...m, source: 'library' });
    }
  }
  await repos.food.addMany(userId, entries);

  // Sleep: a little short this week.
  for (let i = 0; i < 7; i++) await repos.body.logSleep(userId, addDays(today, -i), Math.round((6 + rand() * 1.2) * 2) / 2);

  // Workouts: the phase-1 plan, one missed session last week, bench stuck for its last three sessions.
  const program = PROGRAMS[0]!;
  const seen = new Map<string, number>();
  const workouts: Parameters<Repositories['workouts']['importFinished']>[1][number][] = [];
  const lastWeek = addDays(mondayOf(today), -7);
  for (let d = 0; addDays(start, d) < today; d++) {
    const date = addDays(start, d);
    const day = plannedDay(program, date);
    if (!day || (date >= lastWeek && date < mondayOf(today) && day.id === 'l2')) continue;
    const sets: WorkoutSetInput[] = [];
    let position = 0;
    for (const ex of day.exercises) {
      const n = (seen.get(ex.exerciseId) ?? 0) + 1;
      seen.set(ex.exerciseId, n);
      const steps = ex.exerciseId === 'bench' ? Math.min(Math.floor(n / 2), 2) : Math.floor(n / 2);
      const kg = (START_KG[ex.exerciseId] ?? 10) + steps * (ex.exerciseId === 'goblet' || ex.exerciseId === 'rdl' ? 2 : 2.5);
      const top = ex.reps[1];
      const allTop = ex.exerciseId === 'incline-db-press' && date >= lastWeek;
      for (let s = 0; s < ex.sets; s++) {
        const benchReps = n >= 6 ? 8 : 9; // 35 kg x 9, then stuck at 35 kg x 8: a clear stall
        const reps = allTop ? top : ex.exerciseId === 'bench' ? benchReps : Math.max(ex.reps[0], top - Math.floor(rand() * 3) - (s === ex.sets - 1 ? 1 : 0));
        sets.push({ exerciseId: ex.exerciseId, position, setIndex: s, weightKg: kg, reps, done: true });
      }
      position++;
    }
    workouts.push({ date, title: day.title, programId: program.id, dayId: day.id, sets });
  }
  await repos.workouts.importFinished(userId, workouts);

  // Form Coach history: goblet squats where the knees keep caving, scores creeping up.
  for (let i = 0; i < 5; i++) {
    await repos.coach.addFormSet(userId, {
      date: addDays(today, -30 + i * 6), exerciseId: 'goblet', reps: 8, score: 66 + i * 4, repResults: [],
      topFault: i < 4 ? { id: 'knees-in', message: 'Knees cave inward. Push them out over your toes.' } : null, track: null, fps: null,
    });
  }

  // Posture: forward head improving, shoulders widening.
  const checks: Array<[number, 'front' | 'side', number]> = [[-49, 'side', 17.5], [-49, 'front', 1.31], [-21, 'side', 15], [-21, 'front', 1.33], [-3, 'side', 12.5], [-3, 'front', 1.36]];
  for (const [ago, view, v] of checks) {
    await repos.coach.addPosture(userId, {
      date: addDays(today, ago), view, metrics: {}, landmarks: null,
      forwardHeadDeg: view === 'side' ? v : null, shoulderHipRatio: view === 'front' ? v : null,
    });
  }
  // Tape: a check on day one and one last week. Chest and arms lead the waist.
  await repos.body.logMeasurement(userId, { date: addDays(start, 1), cm: { waist: 70, chest: 84, arm: 25.5, shoulders: 104, neck: 34 } });
  await repos.body.logMeasurement(userId, { date: addDays(today, -6), cm: { waist: 70.4, chest: 85.5, arm: 26.3, shoulders: 106, neck: 34.6 } });

  await repos.coach.log(userId, addDays(start, 21), 'Raised the calorie target to 2800 kcal.');
  return true;
}
