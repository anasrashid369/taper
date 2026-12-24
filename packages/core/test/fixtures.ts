import { addDays, DEFAULT_SET_TARGETS, DEFAULT_THRESHOLDS, type DayKey, type ExerciseInfo, type PlanContext, type Session } from '../src';

export const TODAY: DayKey = '2027-03-17'; // a Wednesday, 10 weeks after a 2027-01-04 start

export const CATALOGUE = new Map<string, ExerciseInfo>([
  ['bench', { id: 'bench', name: 'Bench press', group: 'chest', step: 2.5 }],
  ['squat', { id: 'squat', name: 'Squat', group: 'quads', step: 5 }],
  ['row', { id: 'row', name: 'Barbell row', group: 'back', step: 2.5 }],
  ['pulldown', { id: 'pulldown', name: 'Lat pulldown', group: 'lats', step: 2.5 }],
  ['assist-pullup', { id: 'assist-pullup', name: 'Assisted pull-up', group: 'lats', step: 5, bodyweight: 'assist' }],
  ['plank', { id: 'plank', name: 'Plank', group: 'abs', step: 5, timed: true }],
]);

export function context(over: Partial<PlanContext> = {}): PlanContext {
  return {
    today: TODAY,
    startDate: '2027-01-04',
    startWeightKg: 59,
    measurements: [],
    phase: 1,
    plannedSessionsPerWeek: 4,
    targets: { kcal: 2800, protein: 135, fat: 80, carbs: 410, kcalStep: 150 },
    sessions: [],
    weights: [],
    foodDays: [],
    sleep: [],
    formSets: [],
    posture: [],
    deload: null,
    catalogue: CATALOGUE,
    keyLifts: ['bench', 'squat', 'row'],
    repRanges: new Map([['bench', [6, 10]], ['squat', [6, 10]], ['row', [8, 12]], ['pulldown', [8, 12]], ['assist-pullup', [6, 10]], ['plank', [30, 60]]]),
    setTargets: DEFAULT_SET_TARGETS,
    goal: 'muscle',
    thresholds: DEFAULT_THRESHOLDS,
    snoozed: {},
    ...over,
  };
}

/** One weigh-in a day for `days` days ending today, rising `perWeek` kg a week from `start`. */
export function weighIns(start: number, perWeek: number, days = 21, end: DayKey = TODAY) {
  return Array.from({ length: days }, (_, i) => ({ date: addDays(end, -(days - 1) + i), kg: start + (perWeek / 7) * i }));
}

/** `days` logged food days before today at a fixed intake. */
export function eating(kcal: number, protein = 140, days = 7) {
  return Array.from({ length: days }, (_, i) => ({ date: addDays(TODAY, -(i + 1)), totals: { kcal, protein, fat: 70, carbs: 400 } }));
}

export const session = (date: DayKey, exerciseId: string, sets: Array<[number, number]>): Session => ({
  date,
  entries: [{ exerciseId, sets: sets.map(([weightKg, reps]) => ({ weightKg, reps, done: true })) }],
});

/** Sessions on Mon, Tue, Thu, Fri of every week between two Mondays (inclusive). */
export function fullWeeks(fromMonday: DayKey, weeks: number): Session[] {
  return Array.from({ length: weeks }).flatMap((_, w) =>
    [0, 1, 3, 4].map((d) => session(addDays(fromMonday, w * 7 + d), 'pulldown', [[40, 10], [40, 10], [40, 9]])),
  );
}
