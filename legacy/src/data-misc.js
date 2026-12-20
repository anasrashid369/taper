/* ------------------------------------------------------------------
   Programmes. Each exercise row: [exerciseId, sets, repsLow, repsHigh, note?]
   weekdays uses JS getDay(): 0 Sun ... 6 Sat
   ------------------------------------------------------------------ */
const WARMUP = [
  '5 minutes on a bike or a brisk walk to get warm.',
  '1-2 light sets of your first exercise (about 50% and 70% of the working weight).',
  'Roll your shoulders and hips through a few easy circles before you load anything.'
];

const NECK_BLOCK = [
  ['neck-ext', 2, 12, 20, 'Head weight only for the first 2-3 weeks'],
  ['neck-flex', 2, 12, 20, 'Head weight only for the first 2-3 weeks'],
  ['neck-side', 2, 12, 15, 'Per side'],
  ['shrug', 3, 10, 15]
];

const PROGRAMS = [
  {
    id: 1, name: 'Beginner', months: '0-6', range: [0, 6],
    blurb: 'Upper/lower split, four days a week. Learn the lifts, build a base and get used to eating 2,800 kcal.',
    weekdays: { 1: 'u1', 2: 'l1', 4: 'u2', 5: 'l2' },
    days: {
      u1: { title: 'Upper 1', focus: 'Chest and back emphasis', neck: true, ex: [
        ['bench', 3, 8, 10], ['lat-pulldown', 3, 10, 12], ['incline-db-press', 3, 8, 12], ['cable-row', 3, 10, 12],
        ['db-curl', 2, 10, 12], ['pushdown', 2, 10, 12], ['assisted-pullup', 2, 4, 8, 'Finisher: or slow negative pull-ups']] },
      l1: { title: 'Lower 1', focus: 'Squat and hinge', ex: [
        ['goblet', 3, 8, 10, 'Use the goblet squat or leg press for the first 2-3 weeks, then switch to the barbell squat'],
        ['rdl', 3, 8, 10], ['leg-curl', 3, 10, 12], ['calf', 3, 12, 15], ['plank', 3, 30, 45, 'Seconds']] },
      u2: { title: 'Upper 2', focus: 'Shoulders and arms emphasis', neck: true, ex: [
        ['db-press', 3, 8, 10], ['neutral-pulldown', 3, 8, 12], ['lateral', 3, 12, 15], ['one-arm-row', 3, 10, 12],
        ['cable-fly', 2, 12, 15], ['hammer', 3, 10, 12], ['overhead-ext', 2, 10, 12], ['face-pull', 2, 15, 15],
        ['assisted-pullup', 2, 4, 8, 'Finisher: or slow negative pull-ups']] },
      l2: { title: 'Lower 2', focus: 'Quads, glutes and core', ex: [
        ['leg-press', 3, 10, 12], ['hip-thrust', 3, 8, 12], ['lunge', 2, 10, 10, 'Per leg'], ['leg-ext', 2, 12, 15],
        ['knee-raise', 3, 10, 15]] }
    },
    rules: [
      'Warm up with 5 minutes on a bike or walking, then 1-2 light sets of the first exercise.',
      'Spend the first two weeks on light weights and technique. Film your squat and Romanian deadlift, or ask a gym trainer to check your form once.',
      'Stop each set 1-3 reps before you cannot do another rep with good form.',
      'Rest 2-3 minutes after big lifts and 60-90 seconds after small ones.',
      'Add weight when you reach the top of the rep range on every set: 2.5 kg for upper-body lifts, 5 kg for squat and Romanian deadlift.',
      'Write down every workout and try to beat the last one by one rep or a small weight.',
      'Keep cardio to two easy 20-minute walks a week so you do not burn your surplus.',
      'If a week only allows three sessions, skip Lower 2 for that week rather than shortening every day.'
    ]
  },
  {
    id: 2, name: 'Intermediate', months: '6-18', range: [6, 18],
    blurb: 'Same four-day schedule with more sets, heavier weights and more exercises. Chest, back width, side shoulders and biceps get priority.',
    weekdays: { 1: 'u1', 2: 'l1', 4: 'u2', 5: 'l2' },
    days: {
      u1: { title: 'Upper 1', focus: 'Heavier', neck: true, ex: [
        ['bench', 4, 6, 8], ['pullup', 4, 6, 10, 'Use the lat pulldown until you can do 10 clean pull-ups'], ['ohp', 3, 8, 10],
        ['barbell-row', 3, 8, 10, 'Or chest-supported row'], ['incline-curl', 3, 10, 12], ['pushdown', 3, 10, 12]] },
      l1: { title: 'Lower 1', focus: 'Squat day', ex: [
        ['squat', 4, 6, 8], ['rdl', 3, 8, 10], ['leg-press', 3, 10, 12], ['leg-curl', 3, 10, 12], ['calf', 4, 10, 15],
        ['leg-raise', 3, 10, 15]] },
      u2: { title: 'Upper 2', focus: 'More volume', neck: true, ex: [
        ['incline-db-press', 4, 8, 12], ['neutral-pulldown', 3, 10, 12], ['cable-row', 3, 10, 12], ['low-high-fly', 3, 12, 15],
        ['lateral', 4, 12, 20], ['face-pull', 3, 15, 20, 'Or reverse pec deck'], ['ez-curl', 3, 8, 12], ['hammer', 2, 10, 12]] },
      l2: { title: 'Lower 2', focus: 'Hinge and quads', ex: [
        ['deadlift', 3, 5, 5], ['hack', 3, 8, 10, 'Or front squat or walking lunge'], ['hip-thrust', 3, 8, 12], ['leg-ext', 3, 12, 15],
        ['calf-seated', 3, 12, 15], ['cable-crunch', 3, 12, 15]] }
    },
    rules: [
      'Use the same progression: when you hit the top of the rep range on every set, add weight.',
      'Take an easy deload week every 6-8 weeks: same exercises, about 40% fewer sets and slightly lighter weights.',
      'Take only the last set of isolation exercises (curls, lateral raises, flys) to 0-1 reps from failure. Keep big lifts 1-2 reps short of failure.',
      'Raise calories by about 150-200 kcal for every 5 kg you gain.'
    ]
  },
  {
    id: 3, name: 'Advanced and cut', months: '18-36', range: [18, 36],
    blurb: 'A five-day split that gives weak areas more weekly volume, then an 8-12 week cut to show your abs.',
    weekdays: { 1: 'push', 2: 'pull', 3: 'legs', 5: 'upper', 6: 'arms' },
    days: {
      push: { title: 'Push', focus: 'Chest, shoulders, triceps', neck: true, ex: [
        ['incline-bb-press', 4, 6, 10], ['db-bench', 3, 8, 12], ['ohp', 3, 8, 10], ['cable-fly', 3, 12, 15], ['lateral', 4, 12, 20], ['pushdown', 3, 10, 12]] },
      pull: { title: 'Pull', focus: 'Back and biceps', ex: [
        ['pullup', 4, 6, 10, 'Weighted when you can'], ['barbell-row', 3, 8, 10], ['lat-pulldown', 3, 10, 12], ['cable-row', 3, 10, 12],
        ['rear-delt', 3, 15, 20], ['ez-curl', 3, 8, 12]] },
      legs: { title: 'Legs', focus: 'Quads, hamstrings, calves', ex: [
        ['squat', 4, 6, 8], ['rdl', 3, 8, 10], ['leg-press', 3, 10, 12], ['leg-curl', 3, 10, 12], ['calf', 4, 10, 15]] },
      upper: { title: 'Upper', focus: 'Chest, back, shoulders and your weakest area', neck: true, ex: [
        ['bench', 4, 6, 8], ['barbell-row', 4, 6, 8], ['db-press', 3, 8, 10], ['neutral-pulldown', 3, 10, 12],
        ['low-high-fly', 3, 12, 15, 'Swap for extra sets of whichever area is weakest']] },
      arms: { title: 'Arms, shoulders and abs', focus: 'Pump day', ex: [
        ['incline-curl', 3, 10, 12], ['skull', 3, 8, 12], ['lateral', 4, 12, 20], ['hammer', 3, 10, 12], ['overhead-ext', 3, 10, 12],
        ['leg-raise', 3, 10, 15], ['cable-crunch', 3, 12, 15]] }
    },
    rules: [
      'Give priority muscles 12-20 hard sets a week and keep the others at 8-12.',
      'Vary the angle or grip every 8-12 weeks, but keep the main lifts the same so you can track progress.',
      'Keep deloading every 6-8 weeks.',
      'The cut (last 8-12 weeks): calories about 400-500 kcal below maintenance, aiming to lose 0.3-0.5 kg a week, protein 2.0-2.2 g per kg, keep lifting heavy.',
      'Add 2-3 easy walks of 30-40 minutes a week instead of hard cardio. Stop at about 10-12% body fat.'
    ]
  }
];

/* hard sets per week per muscle (Phase 2 onward), from the plan */
const SET_TARGETS = [
  { g: 'lats', label: 'Lats (V-taper)', lo: 12, hi: 16 },
  { g: 'side', label: 'Side shoulders', lo: 10, hi: 14 },
  { g: 'chest', label: 'Chest', lo: 10, hi: 16 },
  { g: 'back', label: 'Mid back (thickness)', lo: 12, hi: 16 },
  { g: 'biceps', label: 'Biceps', lo: 8, hi: 12 },
  { g: 'triceps', label: 'Triceps', lo: 8, hi: 12 },
  { g: 'abs', label: 'Abs', lo: 6, hi: 10 }
];

/* body weight corridor (months since start -> kg low/high) */
const CORRIDOR = [[0, 59, 59], [6, 64, 65], [12, 67, 69], [18, 70, 71], [36, 74, 78]];

const DEFAULTS = {
  name: 'Asadullah',
  heightCm: 184,
  startDate: '2027-01-04',
  startWeight: 59,
  kcal: 2800, protein: 135, fatMax: 80, fatMeal: 20, carbs: 410, waterMl: 3000,
  phase: 0, // 0 = automatic from start date
  voice: true, camFacing: 'environment',
  restAuto: true, wake: true, theme: 'auto'
};

const SLOTS = [
  { id: 'breakfast', n: 'Breakfast', t: '7:30' },
  { id: 'mid', n: 'Mid-morning', t: '10:30' },
  { id: 'lunch', n: 'Lunch', t: '13:30' },
  { id: 'snack', n: 'Pre-gym snack', t: '16:30' },
  { id: 'dinner', n: 'Dinner (after the gym)', t: '20:00' },
  { id: 'night', n: 'Before bed', t: '22:30' }
];

/* ------------------------------------------------------------------
   Foods. base nutrients are per 100 g / 100 ml when u is g or ml,
   otherwise per 1 unit. Values are approximate.
   ------------------------------------------------------------------ */
const F = (id, n, u, def, k, p, f, c) => ({ id, n, u, def, k, p, f, c, size: (u === 'g' || u === 'ml') ? 100 : 1 });
const FOODS = [
  F('roti', 'Roti, medium, no ghee', 'roti', 1, 110, 3.5, 1, 22),
  F('rice', 'White rice, cooked', 'g', 150, 130, 2.7, 0.3, 28),
  F('chicken-breast', 'Chicken breast, cooked', 'g', 100, 165, 31, 3.6, 0),
  F('chicken-curry', 'Chicken curry, lean (100 g chicken, 1 tsp oil)', 'bowl', 1, 190, 26, 8, 4),
  F('egg', 'Egg, whole', 'egg', 1, 72, 6.3, 4.8, 0.4),
  F('egg-white', 'Egg white', 'white', 1, 17, 3.6, 0.1, 0.2),
  F('daal', 'Daal, 1 cup with 1 tsp oil', 'cup', 1, 230, 12, 5.5, 33),
  F('milk-lf', 'Milk, low-fat', 'ml', 250, 50, 3.2, 1.6, 4.8),
  F('milk-full', 'Milk, full-cream', 'ml', 250, 62, 3.3, 3.5, 4.8),
  F('banana', 'Banana, medium', 'banana', 1, 105, 1.3, 0.4, 27),
  F('oats', 'Oats, dry', 'g', 40, 380, 13, 7, 66),
  F('pbutter', 'Peanut butter, 1 tbsp', 'tbsp', 1, 95, 4, 8, 3),
  F('bread', 'Bread, 1 slice', 'slice', 1, 75, 2.5, 1, 14),
  F('yoghurt-lf', 'Yoghurt, low-fat', 'g', 150, 63, 5.2, 1.5, 7),
  F('dahi', 'Dahi, full-fat', 'g', 150, 98, 3.5, 5, 4),
  F('paneer-lf', 'Paneer, low-fat', 'g', 80, 140, 18, 6, 3),
  F('fish', 'Fish, grilled (rohu or similar)', 'g', 120, 130, 21, 4.5, 0),
  F('tuna', 'Tuna in water', 'g', 100, 116, 26, 1, 0),
  F('potato', 'Potato, boiled', 'g', 150, 87, 1.9, 0.1, 20),
  F('chickpeas', 'Chickpeas (chana), cooked', 'g', 120, 164, 8.9, 2.6, 27),
  F('rajma', 'Kidney beans (rajma), cooked', 'g', 120, 127, 8.7, 0.5, 23),
  F('dates', 'Dates (khajoor)', 'date', 6, 23, 0.2, 0, 6),
  F('honey', 'Honey, 1 tbsp', 'tbsp', 1, 64, 0, 0, 17),
  F('whey', 'Whey protein, 1 scoop', 'scoop', 1, 120, 24, 1.5, 3),
  F('almonds', 'Almonds, 10 nuts', 'x10', 1, 70, 2.6, 6, 2.5),
  F('juice', 'Fruit juice', 'ml', 250, 44, 0.4, 0.1, 10.5),
  F('apple', 'Apple, medium', 'apple', 1, 95, 0.5, 0.3, 25),
  F('orange', 'Orange, medium', 'orange', 1, 62, 1.2, 0.2, 15),
  F('mango', 'Mango, 1 cup sliced', 'cup', 1, 100, 1.4, 0.6, 25),
  F('chai', 'Chai with milk and sugar, 1 cup', 'cup', 1, 60, 2, 2, 9),
  F('oil', 'Cooking oil, 1 tsp', 'tsp', 1, 40, 0, 4.5, 0),
  F('ghee', 'Ghee, 1 tsp', 'tsp', 1, 45, 0, 5, 0),
  F('sugar', 'Sugar, 1 tsp', 'tsp', 1, 16, 0, 0, 4),
  F('naan', 'Naan', 'naan', 1, 260, 8, 5, 48),
  F('paratha', 'Paratha, plain, fried', 'paratha', 1, 260, 5, 12, 32),
  F('biryani', 'Chicken biryani, 1 plate', 'plate', 1, 550, 22, 20, 68),
  F('mutton-curry', 'Mutton or beef curry, 1 bowl', 'bowl', 1, 350, 25, 26, 6),
  F('samosa', 'Samosa, fried', 'samosa', 1, 260, 5, 17, 24)
];
const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));

/* the sample day from the plan: exact figures from the doc, carbs derived */
const SAMPLE_DAY = [
  { slot: 'breakfast', n: 'Omelette (2 whole eggs, 2 whites, 1 tsp oil), 2 rotis, 1 banana, 250 ml low-fat milk', k: 645, p: 36, f: 22 },
  { slot: 'mid', n: 'Shake: 400 ml low-fat milk, 2 bananas, 40 g oats', k: 565, p: 22, f: 9 },
  { slot: 'lunch', n: '200 g cooked rice, chicken curry (100 g chicken, 1 tsp oil), 150 g low-fat yoghurt', k: 555, p: 42, f: 11 },
  { slot: 'snack', n: 'Peanut butter sandwich (2 slices bread, 1 tbsp peanut butter), 1 banana', k: 360, p: 10, f: 10 },
  { slot: 'dinner', n: 'After the gym: 1 cup daal with 1 tsp oil, 150 g cooked rice, 1 roti', k: 565, p: 25, f: 8 },
  { slot: 'night', n: '250 ml low-fat milk', k: 125, p: 8, f: 4 }
].map(r => ({ ...r, c: Math.max(0, Math.round((r.k - 4 * r.p - 9 * r.f) / 4)) }));

/* ------------------------------------------------------------------
   Pre-start checklist, tips, milestones
   ------------------------------------------------------------------ */
const PRESTART = [
  ['doc', 'Book a basic check-up and blood tests (thyroid, vitamin D, B12, blood sugar). It gives you a baseline to compare against later.'],
  ['photos', 'Take baseline photos: front, side and back, same light, same pose. Save them in the Body tab.'],
  ['tape', 'Take your tape measurements: waist, chest, upper arm, shoulders and neck.'],
  ['eat', 'Start eating about 2,800 kcal now. Your stomach needs two to three weeks to adjust to bigger meals.'],
  ['alarms', 'Set six meal alarms on your phone so you eat on schedule instead of waiting for hunger.'],
  ['videos', 'Watch a form video for each Lower 1 and Upper 1 exercise. Every exercise page has a link.'],
  ['gym', 'Pick a gym, check the equipment list (rack, cables, dumbbells, pull-up bar) and buy a water bottle and a towel.'],
  ['trainer', 'Plan to ask a trainer to check your squat and Romanian deadlift form once in the first two weeks.'],
  ['sleep', 'Move your sleep to a regular 7-9 hour window.']
];

const TIPS = [
  'Eat on a schedule, not on appetite. Six small alarms beat one big meal.',
  'Drink most of your water between meals so it does not take up stomach space.',
  'Start your meal with the dense food (rice, roti, chicken), and leave the salad for last.',
  'Weigh yourself every morning and judge by the weekly average, not by one day.',
  'A heavier set only counts if the form stays clean. Film your squat once a month.',
  'Keep each meal under about 20 g of fat. Get extra calories from rice, roti, oats and bananas.',
  'You grow while you sleep. A regular 7-9 hours is part of the programme.',
  'Stop each set 1-3 reps before failure. Save the last rep for the next session.',
  'Add a banana and a glass of milk to a meal you already eat: that is about 250 kcal with no extra effort.',
  'If the scale has not moved in three weeks, add 150-200 kcal a day before touching your training.',
  'Sit and stand tall. Your shoulders and chest look wider the moment your posture improves.',
  'Do a chin tuck right now: 10 slow reps, hold for 5 seconds each.',
  'Do not skip legs. Squats and deadlifts drive growth everywhere.',
  'Keep your neck work light and slow. Never go to failure on it.',
  'Compare yourself to your own photos from last month, not to an influencer.',
  'Take the first two weeks easy. Technique now makes the next 36 months possible.',
  'A banana and a carb snack 1-2 hours before training makes the whole session better.',
  'Slow lowering (2-3 seconds) makes light weights work much harder.'
];
