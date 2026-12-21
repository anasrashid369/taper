import type { Food, Macros } from './types';

export const ZERO_MACROS: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };

/** Macros for `amount` of a food in its own unit (grams, ml or pieces). */
export function macrosFor(food: Food, amount: number): Macros {
  const k = Math.max(0, amount) / food.per;
  return { kcal: food.kcal * k, protein: food.protein * k, fat: food.fat * k, carbs: food.carbs * k };
}

export function sumMacros(items: readonly Macros[]): Macros {
  return items.reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, fat: a.fat + m.fat, carbs: a.carbs + m.carbs }), ZERO_MACROS);
}

/** Energy implied by the macros (Atwater factors), for sanity-checking labels and AI estimates. */
export const atwaterKcal = (m: Omit<Macros, 'kcal'>): number => m.protein * 4 + m.carbs * 4 + m.fat * 9;

/** Starting targets for a lean bulk: maintenance from body weight and activity, plus a small surplus. */
export function leanBulkTargets(weightKg: number, opts: { surplus?: number; activity?: number; fatPerKg?: number; proteinPerKg?: number } = {}): Macros {
  const { surplus = 300, activity = 42, fatPerKg = 1, proteinPerKg = 2.2 } = opts; // ~42 kcal/kg covers a lean, active young adult
  const kcal = Math.round((weightKg * activity + surplus) / 50) * 50;
  const protein = Math.round(weightKg * proteinPerKg);
  const fat = Math.round(weightKg * fatPerKg);
  const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
  return { kcal, protein, fat, carbs };
}
