import type { BodyStats, Goal } from '@taper/core';

/*
 * The example behind the landing preview. Shared by the server (which runs the real rules over it)
 * and the browser (which draws it), so both see exactly the same weigh-ins.
 * Type-only imports from @taper/core: none of the coaching code reaches the browser from here.
 */

/** Ten weeks of daily weigh-ins: past every rule's minimum (3 weeks in, 8 weigh-ins in 21 days, a 3-week window). */
export const EXAMPLE_DAYS = 70;
/** Slider step in kg a week. */
export const RATE_STEP = 0.05;

export interface Example {
  /** Who the example is, for the caption. */
  who: string;
  body: BodyStats;
  /** Slider range in kg a week: from clearly too slow to clearly too fast for this goal. */
  min: number;
  max: number;
  /** Where the slider starts: a rate the rules act on, so the preview opens with real advice. */
  start: number;
}

export const EXAMPLES: Readonly<Record<Goal, Example>> = {
  muscle: { who: 'a 28-year-old man, 178 cm', body: { sex: 'male', age: 28, heightCm: 178, weightKg: 75 }, min: -0.2, max: 0.6, start: 0 },
  'lean-bulk': {
    who: 'a 22-year-old man, 180 cm',
    body: { sex: 'male', age: 22, heightCm: 180, weightKg: 60 },
    min: -0.2,
    max: 0.6,
    start: 0.05,
  },
  'fat-loss': {
    who: 'a 34-year-old woman, 166 cm',
    body: { sex: 'female', age: 34, heightCm: 166, weightKg: 80 },
    min: -1.2,
    max: 0.2,
    start: 0,
  },
  strength: {
    who: 'a 31-year-old woman, 170 cm',
    body: { sex: 'female', age: 31, heightCm: 170, weightKg: 68 },
    min: -0.3,
    max: 0.5,
    start: -0.15,
  },
  fitness: {
    who: 'a 45-year-old man, 175 cm',
    body: { sex: 'male', age: 45, heightCm: 175, weightKg: 82 },
    min: -0.5,
    max: 0.5,
    start: 0.35,
  },
};

/** Slider positions from min to max, rounded so 0.1 + 0.05 never prints as 0.15000000000000002. */
export function ratesFor(e: Example): number[] {
  const n = Math.round((e.max - e.min) / RATE_STEP);
  return Array.from({ length: n + 1 }, (_, i) => Math.round((e.min + i * RATE_STEP) * 100) / 100);
}

/**
 * Daily weigh-ins for a steady weekly rate, with a day-to-day wobble like real water weight.
 * The wobble repeats every 7 days and sums to zero over any 7 of them, so every 7-day average
 * (what the rules compare) sits exactly on the chosen rate.
 */
export function exampleWeights(startKg: number, ratePerWeek: number): number[] {
  return Array.from({ length: EXAMPLE_DAYS + 1 }, (_, d) => startKg + (ratePerWeek * d) / 7 + 0.35 * Math.sin((2 * Math.PI * d) / 7));
}
