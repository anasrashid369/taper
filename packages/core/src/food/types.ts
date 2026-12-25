import type { Macros } from '../domain/types';

/** A household measure and its weight, as published by the source. */
export interface Portion {
  label: string;
  grams: number;
}

/** A food from the sourced table (see data/food-table.ts). Nutrition is per 100 g. */
export interface TableFood {
  id: string;
  name: string;
  /** Other words people search with, such as Urdu names. */
  also: readonly string[];
  per100g: Macros;
  portions: readonly Portion[];
  /** Index into portions of the usual serving, or -1 to start from grams. */
  defaultPortion: number;
  /** Caveat shown with the food. */
  note?: string;
  source: { fdcId: number; dataset: string; description: string };
}
