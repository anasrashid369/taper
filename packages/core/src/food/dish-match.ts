/*
 * Meal camera matching: compare an image embedding (from the SigLIP 2 image model, run in the
 * browser) with the precomputed dish text embeddings, and return the closest visual dishes.
 * The guess only narrows the search: the user picks the exact food and portion from the sourced
 * table, and calories come only from there. Pure: no model, no DOM.
 * Imported as '@taper/core/dish-match', not from the package index, so the 50 KB of embeddings
 * load only with the meal camera.
 */
import { DISH_EMBEDDINGS } from './dish-embeddings';
import { VISUAL_DISHES, type VisualDish } from './visual-dishes';

export interface DishMatch {
  dish: VisualDish;
  /** Cosine similarity between the photo and the dish's text; only useful for ordering. */
  score: number;
}

let cache: Float32Array[] | null = null;

function base64Bytes(b64: string): Uint8Array {
  if (typeof atob === 'function') return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/** The dish vectors, de-quantised and normalised, in DISH_EMBEDDINGS.ids order. */
export function dishVectors(): Float32Array[] {
  if (cache) return cache;
  const { dim, ids, data } = DISH_EMBEDDINGS;
  const q = new Int8Array(base64Bytes(data).buffer);
  if (q.length !== dim * ids.length) throw new Error('dish embeddings are the wrong size');
  cache = ids.map((_, k) => {
    const v = Float32Array.from(q.subarray(k * dim, (k + 1) * dim));
    const n = Math.hypot(...v) || 1;
    return v.map((x) => x / n);
  });
  return cache;
}

/** The `k` dishes closest to an image embedding, best first. */
export function matchDishes(image: ArrayLike<number>, k = 3): DishMatch[] {
  const vs = dishVectors();
  if (image.length !== DISH_EMBEDDINGS.dim) throw new Error(`expected a ${DISH_EMBEDDINGS.dim}-number image embedding`);
  let norm = 0;
  for (let i = 0; i < image.length; i++) norm += image[i]! * image[i]!;
  norm = Math.sqrt(norm) || 1;
  const byId = new Map(VISUAL_DISHES.map((d) => [d.id, d]));
  return DISH_EMBEDDINGS.ids
    .map((id, j) => {
      let s = 0;
      const v = vs[j]!;
      for (let i = 0; i < v.length; i++) s += v[i]! * image[i]!;
      return { dish: byId.get(id)!, score: s / norm };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
