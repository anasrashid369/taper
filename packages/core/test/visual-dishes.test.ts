import { describe, expect, it } from 'vitest';
import { FOOD_TABLE } from '../src/data/food-table';
import { VISUAL_DISHES } from '../src/food/visual-dishes';

describe('the meal camera dish list', () => {
  it('has unique ids, at least one prompt, and only foods from the sourced table', () => {
    const table = new Set(FOOD_TABLE.map((f) => f.id));
    expect(new Set(VISUAL_DISHES.map((d) => d.id)).size).toBe(VISUAL_DISHES.length);
    for (const d of VISUAL_DISHES) {
      expect(d.prompts.length, d.id).toBeGreaterThan(0);
      expect(d.foods.length, d.id).toBeGreaterThan(0);
      for (const id of d.foods) expect(table.has(id), `${d.id}: ${id}`).toBe(true);
    }
  });
});
