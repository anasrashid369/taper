import { describe, expect, it } from 'vitest';
import { FOOD_TABLE } from '../src/data/food-table';
import { ENTRY_LIMITS, macrosForGrams, resolvePortion, searchFoods } from '../src/food/search';
import type { TableFood } from '../src/food/types';

const byName = (name: string) => {
  const f = FOOD_TABLE.find((x) => x.name === name);
  if (!f) throw new Error(`no ${name}`);
  return f;
};
const names = (q: string) => searchFoods(q, FOOD_TABLE).map((f) => f.name);

describe('the sourced food table', () => {
  it('has unique ids and a USDA source for every food', () => {
    expect(new Set(FOOD_TABLE.map((f) => f.id)).size).toBe(FOOD_TABLE.length);
    for (const f of FOOD_TABLE) {
      expect(f.id).toBe(`fdc-${f.source.fdcId}`);
      expect(f.source.dataset).toMatch(/^(SR Legacy|FNDDS)/);
      expect(f.source.description.length).toBeGreaterThan(2);
    }
  });

  it('has all four values, in a plausible range, and energy that agrees with them', () => {
    for (const f of FOOD_TABLE) {
      const { kcal, protein, fat, carbs } = f.per100g;
      for (const v of [kcal, protein, fat, carbs]) expect(v).toBeGreaterThanOrEqual(0);
      expect(protein + fat + carbs).toBeLessThanOrEqual(101);
      expect(kcal).toBeLessThanOrEqual(902);
      // Atwater 4/4/9 within 15% or 10 kcal: USDA uses food-specific factors, so exact agreement is not expected.
      const atwater = protein * 4 + carbs * 4 + fat * 9;
      expect(Math.abs(atwater - kcal), f.name).toBeLessThanOrEqual(Math.max(10, kcal * 0.15));
    }
  });

  it('gives every food a usable default serving', () => {
    for (const f of FOOD_TABLE) {
      expect(f.portions.length, f.name).toBeGreaterThan(0);
      const p = f.portions[f.defaultPortion];
      expect(p, f.name).toBeDefined();
      expect(p!.grams).toBeGreaterThan(0);
    }
  });

  it('keeps known USDA values (spot checks against the published records)', () => {
    // FDC 171844 Bread, chapati or roti, plain, commercially prepared: 297 kcal, 11.25 g protein per 100 g; 1 piece = 68 g.
    expect(byName('Roti / chapati').per100g).toMatchObject({ kcal: 297, protein: 11.25 });
    expect(byName('Roti / chapati').portions[0]).toEqual({ label: '1 piece', grams: 68 });
    // FDC 2706538 Biryani with chicken: 104 kcal, 7.15 g protein; 1 cup = 196 g.
    expect(byName('Biryani, chicken').per100g).toMatchObject({ kcal: 104, protein: 7.15 });
  });
});

describe('searchFoods', () => {
  it('finds foods by Urdu names as well as English', () => {
    expect(names('roti')[0]).toMatch(/^Roti/);
    expect(names('anda')).toContain('Egg, boiled');
    expect(names('dahi')).toContain('Yoghurt, plain, whole milk');
    expect(names('chana')).toContain('Chickpeas, boiled (no oil)');
  });

  it('ranks foods named by the query above foods that only list it as a search word', () => {
    const r = names('rice');
    expect(r[0]).toMatch(/^Rice/);
    expect(r.indexOf('Biryani, chicken')).toBeGreaterThan(r.indexOf('Rice, white, boiled (no oil)'));
  });

  it('needs every word to match, ignores case and punctuation, and matches prefixes', () => {
    expect(names('CHICKEN   breast!')[0]).toBe('Chicken breast, roasted, no skin');
    expect(names('chick bre')[0]).toBe('Chicken breast, roasted, no skin');
    expect(names('chicken pizza')).toEqual([]);
  });

  it('returns nothing for an empty query and respects the limit', () => {
    expect(searchFoods('  ', FOOD_TABLE)).toEqual([]);
    expect(searchFoods('a', FOOD_TABLE, 3)).toHaveLength(3);
  });
});

describe('portions', () => {
  const food: TableFood = {
    id: 'fdc-1', name: 'Test', also: [], per100g: { kcal: 200, protein: 10, fat: 5, carbs: 30 },
    portions: [{ label: '1 piece', grams: 50 }], defaultPortion: 0, source: { fdcId: 1, dataset: 'SR Legacy', description: 'Test' },
  };

  it('scales per-100 g values to the weight eaten', () => {
    expect(macrosForGrams(food, 150)).toEqual({ kcal: 300, protein: 15, fat: 7.5, carbs: 45 });
    expect(macrosForGrams(food, 33)).toEqual({ kcal: 66, protein: 3.3, fat: 1.7, carbs: 9.9 });
  });

  it('turns servings into grams and keeps the serving as the stored unit', () => {
    expect(resolvePortion(food, { kind: 'portion', index: 0, quantity: 2 })).toEqual({ ok: true, grams: 100, amount: 2, unit: '1 piece', label: '2 × 1 piece (100 g)' });
    expect(resolvePortion(food, { kind: 'portion', index: 0, quantity: 1 })).toMatchObject({ ok: true, label: '1 piece (50 g)' });
    expect(resolvePortion(food, { kind: 'portion', index: 0, quantity: 0.5 })).toMatchObject({ ok: true, grams: 25 });
    expect(resolvePortion(food, { kind: 'grams', grams: 120 })).toEqual({ ok: true, grams: 120, amount: 120, unit: 'g', label: '120 g' });
  });

  it('rejects missing, zero, negative and implausible amounts', () => {
    expect(resolvePortion(food, { kind: 'portion', index: 3, quantity: 1 }).ok).toBe(false);
    expect(resolvePortion(food, { kind: 'portion', index: 0, quantity: 0 }).ok).toBe(false);
    expect(resolvePortion(food, { kind: 'portion', index: 0, quantity: ENTRY_LIMITS.maxServings + 1 }).ok).toBe(false);
    expect(resolvePortion(food, { kind: 'grams', grams: -5 }).ok).toBe(false);
    expect(resolvePortion(food, { kind: 'grams', grams: 0.01 }).ok).toBe(false); // rounds to 0 g
    expect(resolvePortion(food, { kind: 'portion', index: 0, quantity: 0.001 }).ok).toBe(false); // rounds to 0 servings
    expect(resolvePortion(food, { kind: 'grams', grams: Number.NaN }).ok).toBe(false);
    expect(resolvePortion(food, { kind: 'grams', grams: ENTRY_LIMITS.maxGrams + 1 }).ok).toBe(false);
  });
});
