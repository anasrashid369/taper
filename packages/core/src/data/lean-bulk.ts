/**
 * Content for the skinny-to-muscular track: the eating day, the shake, the roadmap and the honest
 * guide to building the look. Numbers come from the food library, so what the app logs matches
 * what it shows. General guidance, not medical advice.
 */
import { macrosFor, sumMacros } from '../domain/nutrition';
import type { Macros } from '../domain/types';
import { FOODS, MEAL_SLOTS } from './foods';

const FOOD = new Map(FOODS.map((f) => [f.id, f]));

export interface RecipeItem {
  foodId: string;
  amount: number;
}

export interface PlannedMeal {
  slot: string;
  time: string;
  title: string;
  items: readonly RecipeItem[];
}

export function recipeMacros(items: readonly RecipeItem[]): Macros {
  return sumMacros(
    items.map(({ foodId, amount }) => {
      const food = FOOD.get(foodId);
      if (!food) throw new Error(`Recipe uses unknown food ${foodId}`);
      return macrosFor(food, amount);
    }),
  );
}

/** Units that read as "1 tbsp peanut butter"; the rest read as "2 slices of bread". */
const SPOON = new Set(['tbsp', 'tsp']);
const plural = (word: string, n: number) => (n === 1 || word.endsWith('s') ? word : `${word}s`);

/** "400 ml low-fat milk", "2 rotis", "2 slices of bread", "1 tbsp peanut butter". */
export function describeItem({ foodId, amount }: RecipeItem): string {
  const food = FOOD.get(foodId);
  if (!food) return foodId;
  // "Milk, low-fat" -> "low-fat milk"; any other note after the comma is dropped.
  const [head = '', note] = food.name.split(',').map((x) => x.trim().toLowerCase());
  const name = note === 'low-fat' ? `low-fat ${head}` : head;
  const unit = food.unit;
  if (unit === 'g' || unit === 'ml') return `${amount} ${unit} ${name}`;
  // The unit is the thing itself (roti, egg, egg white, banana, date).
  if (name.endsWith(unit) || name.startsWith(unit)) return `${amount} ${plural(name, amount)}`;
  if (SPOON.has(unit)) return `${amount} ${unit} ${name}`;
  return `${amount} ${plural(unit, amount)} of ${name}`;
}

/** Blend and drink: the easiest 560 kcal of the day, with little fat. */
export const BULK_SHAKE = {
  id: 'bulk-shake',
  name: 'Banana, milk and oats shake',
  items: [
    { foodId: 'milk-lf', amount: 400 },
    { foodId: 'banana', amount: 2 },
    { foodId: 'oats', amount: 40 },
  ],
  extras: ['A tablespoon of honey adds about 60 kcal.', 'A scoop of whey adds about 120 kcal and 24 g of protein.'],
} as const;

/** Six meals about three hours apart, about 2,800 kcal, with no meal far above 20 g of fat. */
export const BULK_DAY: readonly PlannedMeal[] = [
  { slot: 'breakfast', time: '07:30', title: 'Omelette, rotis and milk', items: [{ foodId: 'egg', amount: 2 }, { foodId: 'egg-white', amount: 2 }, { foodId: 'oil', amount: 1 }, { foodId: 'roti', amount: 2 }, { foodId: 'banana', amount: 1 }, { foodId: 'milk-lf', amount: 250 }] },
  { slot: 'mid', time: '10:30', title: 'The shake', items: BULK_SHAKE.items },
  { slot: 'lunch', time: '13:30', title: 'Rice, chicken curry and yoghurt', items: [{ foodId: 'rice', amount: 200 }, { foodId: 'chicken-curry', amount: 1 }, { foodId: 'yoghurt-lf', amount: 150 }] },
  { slot: 'snack', time: '16:30', title: 'Peanut butter sandwich and a banana', items: [{ foodId: 'bread', amount: 2 }, { foodId: 'pbutter', amount: 1 }, { foodId: 'banana', amount: 1 }] },
  { slot: 'dinner', time: '20:00', title: 'Daal, rice and a roti (after the gym)', items: [{ foodId: 'daal', amount: 1 }, { foodId: 'rice', amount: 150 }, { foodId: 'roti', amount: 1 }] },
  { slot: 'night', time: '22:30', title: 'A glass of milk', items: [{ foodId: 'milk-lf', amount: 250 }] },
];

const hhmm = (t: string) => t.padStart(5, '0');

/** The meal slot something eaten at `time` ("HH:MM") belongs to: the latest one already started, else breakfast. */
export function mealSlotAt(time: string): string {
  return MEAL_SLOTS.filter((s) => hhmm(s.time) <= hhmm(time)).at(-1)?.id ?? MEAL_SLOTS[0]!.id;
}

/** The next planned meal from `time`, wrapping to breakfast after the last one. */
export function nextMeal(time: string, meals: readonly PlannedMeal[] = BULK_DAY): PlannedMeal {
  return meals.find((m) => hhmm(m.time) >= hhmm(time)) ?? meals[0]!;
}

/** About how much "one roti and a banana" changes the day: the plan's unit for small adjustments. */
export const SMALL_CHANGE_KCAL = 215;

export const EAT_MORE_TIPS: readonly { title: string; body: string }[] = [
  { title: 'Eat on a schedule', body: 'Six times a day, about every three hours, with alarms. Eat even when you are not hungry, and keep each meal moderate rather than huge.' },
  { title: 'Drink some of your calories', body: 'The shake goes down in two minutes and barely fills you. Juice and milk count too.' },
  { title: 'Water between meals', body: 'Sip with meals and drink most of your water between them, so it does not take up stomach space.' },
  { title: 'Dense food first', body: 'Start with rice, roti, chicken or eggs. Leave salad and raw vegetables for the end: fibre fills you fast.' },
  { title: 'Small, rich foods', body: 'White rice, bread, potatoes, dates, bananas, honey, juice and milk give a lot of energy in a small portion.' },
  { title: 'Add to meals you already eat', body: 'An extra roti, a banana with breakfast, a glass of milk at night or six dates before training: 150-300 kcal each, no new meal.' },
  { title: 'Fuel the session', body: 'A carbohydrate snack one or two hours before training, and a full meal within two hours after.' },
  { title: 'Weigh food for two weeks', body: 'Weigh rice and chicken until you can judge portions by eye. The first weeks feel like a chore; appetite usually rises once you start lifting.' },
];

export const LOW_FAT_TIPS: readonly string[] = [
  'Keep fat moderate and spread out: no more than about 20 g in one meal. Get the extra energy from carbohydrate and protein.',
  'Lighter fats work well: eggs (two whole plus whites), a little peanut butter or nuts, and one teaspoon of oil per cooked dish.',
  'Go easy on deep-fried food, fatty red meat, cream, butter and lots of ghee.',
  'Lean protein: chicken breast, fish, egg whites, daal, low-fat yoghurt and low-fat milk. If whey bloats you, try whey isolate.',
  'Add new foods one at a time and note anything that upsets your stomach.',
];

export interface Phase {
  id: number;
  name: string;
  months: string;
  weight: string;
  training: string;
  goal: string;
}

/** The three phases. You move on when progress stalls, not when the calendar says so. */
export const BULK_PHASES: readonly Phase[] = [
  { id: 1, name: 'Beginner', months: 'Months 0-6', weight: 'About +5 kg', training: 'Upper/lower, four days a week', goal: 'Learn the lifts, build a base and get used to eating more.' },
  { id: 2, name: 'Intermediate', months: 'Months 6-18', weight: 'About +6 kg more', training: 'Upper/lower, more sets and heavier weights', goal: 'Add size to chest, back, shoulders and arms.' },
  { id: 3, name: 'Advanced and cut', months: 'Months 18-36', weight: 'A last few kg, then lean down', training: 'Five-day split, then an 8-12 week cut', goal: 'Bring up weak points, then lose fat to show the abs.' },
];

export const LOOK_GOALS: readonly { goal: string; builds: string; exercises: string; sets: string }[] = [
  { goal: 'Wide V-taper', builds: 'Lats and side shoulders', exercises: 'Pull-ups, lat pulldown, lateral raise', sets: '12-16 lats, 10-14 side delts' },
  { goal: 'Fuller chest', builds: 'Incline and flat pressing plus flys', exercises: 'Incline press, flat press, cable fly', sets: '10-16' },
  { goal: 'Thick back', builds: 'Rows and hinges', exercises: 'Barbell row, cable row, Romanian deadlift, face pull', sets: '12-16' },
  { goal: 'Bigger arms', builds: 'Curls and triceps work', exercises: 'Incline curl, EZ-bar curl, hammer curl, pushdown', sets: '8-12 each' },
  { goal: 'Visible lower abs', builds: 'Low body fat plus core work', exercises: 'Hanging leg raise, cable crunch', sets: '6-10' },
];

export const LOOK_POINTS: readonly string[] = [
  'Abs show mainly through low body fat, around 10-12%. Ab work makes them thicker, but no exercise burns fat from one spot.',
  'Do not skip legs. Squats and deadlifts drive overall growth, and thin legs under a big upper body look out of proportion.',
  'Stand and sit tall. Shoulders back and a straight upper back make the chest and shoulders look wider straight away.',
];

export const NECK_RULES: readonly string[] = [
  'Twice a week, 5-8 minutes at the end of both upper days.',
  'Head weight only for the first 2-3 weeks, then add 1-2.5 kg or a band, in small steps.',
  'Slow reps, about 2 seconds up and 2 down, through a pain-free range. No jerking.',
  'Stop 2-3 reps before failure. Never train the neck to failure.',
  'No neck bridges and no heavy weights on the neck.',
  'Stop and see a doctor if you feel tingling, numbness, dizziness, or sharp or radiating pain. See one before you start if you have had neck or spine problems.',
];

export const FACE_WORKS: readonly { change: string; how: string }[] = [
  { change: 'Less facial fat', how: 'The jaw and cheekbones show most at about 10-13% body fat. The face can look rounder while gaining; that is normal.' },
  { change: 'Thicker neck and traps', how: 'A wider neck and shoulders make the jaw look sharper by contrast.' },
  { change: 'Head posture', how: 'Chin tucks daily (10 reps, 5-second hold), plus rows and face pulls.' },
  { change: 'Less puffiness', how: 'Sleep 7-9 hours, drink water and go easy on salty food late at night.' },
  { change: 'Skin, hair and beard', how: 'A gentle cleanser, moisturiser and sunscreen; a haircut and beard line that suit your face.' },
];

export const FACE_MYTHS: readonly string[] = [
  'Face exercises, jaw trainers and "mewing" have no solid evidence of changing bone or fat in adults.',
  'Chewing hard gum for hours can enlarge the jaw muscles a little, but it often causes jaw-joint pain, clicking and headaches.',
  'Fat cannot be burned from the face alone. Only overall fat loss thins the face.',
  'Before-and-after photos online use different light, angles, flexing and filters. Compare yourself with your own monthly photos instead.',
];

export const BULK_MISTAKES: readonly string[] = [
  'Training hard but eating 2,000-2,300 kcal a day.',
  'Changing the programme every two weeks instead of giving one 8-12 weeks.',
  'Lifting too heavy with bad form, which costs months to injury.',
  'Skipping legs, or training only chest and biceps.',
  'Sleeping 5-6 hours and wondering why progress is slow.',
  'A "dirty bulk" of fast food and sweets: mostly fat.',
  'Lots of cardio, which burns the surplus you are trying to build.',
];

/** When to stop following an app and see a professional. */
export const SEE_A_DOCTOR: readonly string[] = [
  'You still cannot gain weight after 6-8 weeks, even after adding 200-300 kcal a day. Ask for basic blood tests such as thyroid, vitamin D, B12 and blood sugar.',
  'You have repeated stomach pain, bloating or diarrhoea after meals for more than a few weeks.',
  'You feel chest pain, faintness or unusual breathlessness during training.',
];
