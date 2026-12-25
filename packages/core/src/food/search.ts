import type { Macros } from '../domain/types';
import type { TableFood } from './types';

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();

const words = (s: string) => normalize(s).split(' ').filter(Boolean);

interface Indexed {
  food: TableFood;
  name: string[];
  also: string[];
}

const cache = new WeakMap<readonly TableFood[], Indexed[]>();
function index(foods: readonly TableFood[]): Indexed[] {
  let idx = cache.get(foods);
  if (!idx) {
    idx = foods.map((food) => ({ food, name: words(food.name), also: food.also.flatMap(words) }));
    cache.set(foods, idx);
  }
  return idx;
}

/** How well one query word matches a list of words: exact beats prefix; 0 if neither. */
function wordScore(q: string, list: readonly string[], exact: number, prefix: number): number {
  let best = 0;
  for (const w of list) {
    if (w === q) return exact;
    if (w.startsWith(q)) best = prefix;
  }
  return best;
}

/**
 * Foods whose name or search words start with every word typed, best first. Matches in the name
 * rank above matches in the extra words, whole words above prefixes, and earlier table order breaks ties.
 */
export function searchFoods(query: string, foods: readonly TableFood[], limit = 12): TableFood[] {
  const q = words(query);
  if (!q.length) return [];
  const scored: Array<{ food: TableFood; score: number; order: number }> = [];
  index(foods).forEach((it, order) => {
    let score = 0;
    for (const w of q) {
      const s = Math.max(wordScore(w, it.name, 4, 3), wordScore(w, it.also, 2, 1));
      if (!s) return;
      score += s;
    }
    if (it.name[0] && it.name[0].startsWith(q[0]!)) score += 1; // the name starts with what was typed
    scored.push({ food: it.food, score, order });
  });
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).slice(0, limit).map((s) => s.food);
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Nutrition for `grams` of a table food, rounded to 0.1. */
export function macrosForGrams(food: TableFood, grams: number): Macros {
  const k = Math.max(0, grams) / 100;
  const m = food.per100g;
  return { kcal: round1(m.kcal * k), protein: round1(m.protein * k), fat: round1(m.fat * k), carbs: round1(m.carbs * k) };
}

/** Limits on what one entry may be, to catch typos such as 1500 eggs. */
export const ENTRY_LIMITS = { maxGrams: 3000, maxServings: 20, maxEntriesPerDay: 100 } as const;

export type PortionChoice = { kind: 'portion'; index: number; quantity: number } | { kind: 'grams'; grams: number };

export type ResolvedPortion = { ok: true; grams: number; amount: number; unit: string; label: string } | { ok: false; error: string };

/** Turns what was picked (so many servings, or grams) into a weight, and the amount and unit to store. */
export function resolvePortion(food: TableFood, choice: PortionChoice): ResolvedPortion {
  if (choice.kind === 'grams') {
    const g = choice.grams;
    if (!Number.isFinite(g) || g <= 0) return { ok: false, error: 'Enter how many grams.' };
    if (g > ENTRY_LIMITS.maxGrams) return { ok: false, error: `That is more than ${ENTRY_LIMITS.maxGrams / 1000} kg. Split it into smaller entries.` };
    const grams = round1(g);
    if (grams <= 0) return { ok: false, error: 'Enter how many grams.' };
    return { ok: true, grams, amount: grams, unit: 'g', label: `${grams} g` };
  }
  const p = food.portions[choice.index];
  if (!p) return { ok: false, error: 'Pick a serving size.' };
  const n = choice.quantity;
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'Enter how many servings.' };
  if (n > ENTRY_LIMITS.maxServings) return { ok: false, error: `At most ${ENTRY_LIMITS.maxServings} servings in one entry.` };
  const quantity = Math.round(n * 100) / 100;
  const grams = round1(p.grams * quantity);
  if (quantity <= 0 || grams <= 0) return { ok: false, error: 'Enter how many servings.' }; // too small to round to anything
  const servings = quantity === 1 ? p.label : `${quantity} × ${p.label}`;
  return { ok: true, grams, amount: quantity, unit: p.label, label: `${servings} (${grams} g)` };
}
