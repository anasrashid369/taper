import { describe, expect, it } from 'vitest';
import { DISH_EMBEDDINGS } from '../src/food/dish-embeddings';
import { dishVectors, matchDishes } from '../src/food/dish-match';
import { VISUAL_DISHES } from '../src/food/visual-dishes';

// Mechanics only. How well real photos match is measured offline; see docs/camera-tests.md.

describe('dish embeddings', () => {
  it('cover exactly the dish list, in the same order', () => {
    expect(DISH_EMBEDDINGS.ids).toEqual(VISUAL_DISHES.map((d) => d.id));
  });

  it('decode to unit vectors of the right size', () => {
    const vs = dishVectors();
    expect(vs).toHaveLength(VISUAL_DISHES.length);
    for (const v of vs) {
      expect(v).toHaveLength(DISH_EMBEDDINGS.dim);
      expect(Math.hypot(...v)).toBeCloseTo(1, 5);
    }
  });
});

describe('matchDishes', () => {
  it('puts a dish first when the image embedding is that dish', () => {
    const vs = dishVectors();
    for (const k of [0, 6, 20, VISUAL_DISHES.length - 1]) {
      const scaled = Array.from(vs[k]!, (x) => x * 3); // scale must not matter
      const m = matchDishes(scaled);
      expect(m).toHaveLength(3);
      expect(m[0]!.dish.id).toBe(VISUAL_DISHES[k]!.id);
      expect(m[0]!.score).toBeCloseTo(1, 5);
      expect(m[0]!.score).toBeGreaterThanOrEqual(m[1]!.score);
    }
  });

  it('refuses an embedding of the wrong size', () => {
    expect(() => matchDishes([1, 2, 3])).toThrow();
  });
});
