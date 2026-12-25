#!/usr/bin/env node
/**
 * Builds src/data/food-table.ts from USDA FoodData Central CSV downloads, for the foods listed in
 * food-selection.json. Every number in the output comes from the CSVs; nothing is typed by hand.
 *
 *   node scripts/build-food-table.mjs <sr-legacy-csv-dir> <fndds-csv-dir>
 *
 * Downloads (public domain, CC0 1.0) from https://fdc.nal.usda.gov/download-datasets:
 *   FoodData_Central_sr_legacy_food_csv_2018-04.zip, FoodData_Central_survey_food_csv_2024-10-31.zip
 */
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [srDir, fnddsDir] = process.argv.slice(2);
if (!srDir || !fnddsDir) {
  console.error('usage: node scripts/build-food-table.mjs <sr-legacy-csv-dir> <fndds-csv-dir>');
  process.exit(1);
}
const DATASETS = [
  { key: 'sr', dir: srDir, label: 'SR Legacy (April 2018)' },
  { key: 'fndds', dir: fnddsDir, label: 'FNDDS 2021-2023 (October 2024)' },
];
// SR Legacy keys nutrients by id, FNDDS by nutrient number.
const NUTRIENT = { 1008: 'kcal', 1003: 'protein', 1004: 'fat', 1005: 'carbs', 208: 'kcal', 203: 'protein', 204: 'fat', 205: 'carbs' };
// Measures that mean little to someone logging a meal.
const SKIP_PORTION = /guideline|school container|surface inch|cubic inch|yield|not specified|crust not eaten|snack-size/i;

/** Parses one CSV line (FDC quotes every field; quotes inside are doubled). */
function parseLine(line) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') out.push(cur), (cur = '');
    else cur += c;
  }
  out.push(cur);
  return out;
}

async function rows(file, keep) {
  const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity });
  let head = null;
  const out = [];
  for await (const line of rl) {
    if (!line) continue;
    const cells = parseLine(line);
    if (!head) {
      head = cells;
      continue;
    }
    const r = Object.fromEntries(head.map((h, i) => [h, cells[i] ?? '']));
    if (keep(r)) out.push(r);
  }
  return out;
}

const selection = JSON.parse(readFileSync(join(here, 'food-selection.json'), 'utf8')).foods;
const wanted = new Map(selection.map((s) => [String(s.fdc), s]));
const found = new Map();

for (const ds of DATASETS) {
  for (const r of await rows(join(ds.dir, 'food.csv'), (r) => wanted.has(r.fdc_id))) {
    found.set(r.fdc_id, { dataset: ds.label, description: r.description, n: {}, portions: [] });
  }
  for (const r of await rows(join(ds.dir, 'food_nutrient.csv'), (r) => found.has(r.fdc_id) && NUTRIENT[r.nutrient_id])) {
    found.get(r.fdc_id).n[NUTRIENT[r.nutrient_id]] = Number(r.amount);
  }
  const units = new Map((await rows(join(ds.dir, 'measure_unit.csv'), () => true)).map((r) => [r.id, r.name]));
  for (const r of await rows(join(ds.dir, 'food_portion.csv'), (r) => found.has(r.fdc_id))) {
    const unit = units.get(r.measure_unit_id) ?? '';
    const modifier = /^\d+$/.test(r.modifier) ? '' : r.modifier;
    const label = [r.amount, unit === 'undetermined' ? '' : unit, r.portion_description, modifier].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const grams = Number(r.gram_weight);
    if (!(grams > 0) || !label || SKIP_PORTION.test(label)) continue;
    const f = found.get(r.fdc_id);
    if (!f.portions.some((p) => p.label === label)) f.portions.push({ label, grams, seq: Number(r.seq_num) || 0 });
  }
}

const problems = [];
const foods = selection.map((s) => {
  const f = found.get(String(s.fdc));
  if (!f) return problems.push(`fdc ${s.fdc} (${s.name}) not found`), null;
  for (const k of ['kcal', 'protein', 'fat', 'carbs']) if (typeof f.n[k] !== 'number') problems.push(`fdc ${s.fdc} (${s.name}) has no ${k}`);
  const portions = f.portions.sort((a, b) => a.seq - b.seq || a.grams - b.grams).map(({ label, grams }) => ({ label, grams }));
  const pick = s.portion ? portions.findIndex((p) => p.label.toLowerCase().includes(s.portion.toLowerCase())) : -1;
  if (s.portion && pick < 0) problems.push(`fdc ${s.fdc} (${s.name}): no portion matching "${s.portion}" in [${portions.map((p) => p.label).join('; ')}]`);
  return {
    id: `fdc-${s.fdc}`,
    name: s.name,
    also: s.also ?? [],
    per100g: { kcal: f.n.kcal, protein: f.n.protein, fat: f.n.fat, carbs: f.n.carbs },
    portions,
    defaultPortion: pick,
    ...(s.note ? { note: s.note } : {}),
    source: { fdcId: s.fdc, dataset: f.dataset, description: f.description },
  };
});
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const ids = new Set();
for (const f of foods) {
  if (ids.has(f.id)) throw new Error(`duplicate ${f.id}`);
  ids.add(f.id);
}

const out = `/* Generated by scripts/build-food-table.mjs from USDA FoodData Central. Do not edit by hand: change
 * scripts/food-selection.json and run the script again.
 *
 * Source: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019.
 * fdc.nal.usda.gov. Public domain (CC0 1.0). Datasets: ${DATASETS.map((d) => d.label).join('; ')}.
 * Values are per 100 g as published; portions are USDA household measures with their gram weights.
 */
import type { TableFood } from '../food/types';

export const FOOD_TABLE: readonly TableFood[] = ${JSON.stringify(foods, null, 2)};
`;
writeFileSync(join(here, '..', 'src', 'data', 'food-table.ts'), out);
console.log(`Wrote ${foods.length} foods.`);
