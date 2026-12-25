'use server';
import { atwaterKcal, ENTRY_LIMITS, macrosForGrams, resolvePortion, type DayKey } from '@taper/core';
import { FOOD_TABLE } from '@taper/core/food-table';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { safeAction, UserFacingError } from '@/server/actions/safe-action';
import type { Repositories } from '@/server/repositories/ports';
import { SLOT_IDS } from './slots';

const FOODS = new Map(FOOD_TABLE.map((f) => [f.id, f]));
const slot = z.enum(SLOT_IDS, { error: 'Pick a meal.' });
const n = (v: number) => Math.round(v).toLocaleString('en-US');

/** Keeps a scripted client (a demo account included) from filling the database one entry at a time. */
async function roomForAnother(repos: Repositories, userId: string, today: DayKey) {
  if ((await repos.food.entries(userId, today)).length >= ENTRY_LIMITS.maxEntriesPerDay) {
    throw new UserFacingError(`That is ${ENTRY_LIMITS.maxEntriesPerDay} entries today, the most one day can hold.`);
  }
}

/**
 * Logs a food from the sourced table. Only the food, serving and amount come from the browser: the
 * nutrition is worked out here from the table, so a tampered request cannot save made-up values.
 */
export const logTableFood = safeAction(
  z.object({
    foodId: z.string().min(1).max(32),
    slot,
    serving: z.string().regex(/^(g|\d{1,2})$/, 'Pick a serving size.'),
    amount: z.coerce.number({ error: 'Enter an amount.' }),
  }),
  async (input, { user, services, today }) => {
    const food = FOODS.get(input.foodId);
    if (!food) throw new UserFacingError('That food is no longer in the list. Search again.');
    const portion = resolvePortion(
      food,
      input.serving === 'g' ? { kind: 'grams', grams: input.amount } : { kind: 'portion', index: Number(input.serving), quantity: input.amount },
    );
    if (!portion.ok) return { ok: false, error: portion.error, fieldErrors: { amount: [portion.error] } };
    await roomForAnother(services.repos, user.id, today);
    const m = macrosForGrams(food, portion.grams);
    await services.repos.food.add(user.id, {
      date: today, slot: input.slot, name: food.name, foodId: food.id, amount: portion.amount, unit: portion.unit, ...m, source: 'library',
    });
    refresh();
    return { ok: true, message: `Added ${food.name}, ${portion.label}: ${n(m.kcal)} kcal, ${n(m.protein)} g protein.` };
  },
);

// A blank box is "not given", never 0: z.coerce.number alone would turn '' into 0.
const blank = (v: unknown) => (v === '' || v === null ? undefined : v);
const grams = (label: string, max: number) => z.coerce.number({ error: `Enter ${label.toLowerCase()} as a number.` }).min(0, `${label} cannot be negative.`).max(max, `${label} looks too high.`);

/** Logs a food the table does not have, with the values from its label or recipe. */
export const logCustomFood = safeAction(
  z.object({
    name: z.string().trim().min(1, 'Name the food.').max(80, 'Keep the name under 80 characters.'),
    slot,
    kcal: z.preprocess(blank, z.coerce.number({ error: 'Enter the calories.' }).min(1, 'Enter the calories.').max(5000, 'That is more than 5,000 kcal. Split it into smaller entries.')),
    protein: z.preprocess(blank, grams('Protein', 400).optional()).refine((v) => v !== undefined, 'Enter the protein, 0 if it has none.'),
    fat: z.preprocess(blank, grams('Fat', 400).optional()),
    carbs: z.preprocess(blank, grams('Carbs', 800).optional()),
  }),
  async (input, { user, services, today }) => {
    const protein = input.protein!;
    const fat = input.fat ?? 0;
    const carbs = input.carbs ?? 0;
    // The parts cannot hold much more energy than the whole: catches grams typed into the calories box and the like.
    const fromParts = atwaterKcal({ protein, fat, carbs });
    if (fromParts > input.kcal * 1.2 + 20) {
      const error = `Those amounts add up to about ${n(fromParts)} kcal, more than the ${n(input.kcal)} entered. Check the numbers.`;
      return { ok: false, error, fieldErrors: { kcal: [error] } };
    }
    await roomForAnother(services.repos, user.id, today);
    const r1 = (v: number) => Math.round(v * 10) / 10;
    await services.repos.food.add(user.id, {
      date: today, slot: input.slot, name: input.name, foodId: null, amount: 1, unit: 'serving',
      kcal: r1(input.kcal), protein: r1(protein), fat: r1(fat), carbs: r1(carbs), source: 'custom',
    });
    refresh();
    return { ok: true, message: `Added ${input.name}: ${n(input.kcal)} kcal, ${n(protein)} g protein.` };
  },
);

export const removeFood = safeAction(z.object({ id: z.uuid() }), async ({ id }, { user, services }) => {
  await services.repos.food.remove(user.id, id);
  refresh();
  return { ok: true, message: 'Removed.' };
});
