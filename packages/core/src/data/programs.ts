/* Generated from the v0 offline app (legacy/src). Edit here from now on. */
import type { Program, ProgramExercise } from '../domain/types';

export const WARMUP: readonly string[] = [
  '5 minutes on a bike or a brisk walk to get warm.',
  '1-2 light sets of your first exercise (about 50% and 70% of the working weight).',
  'Roll your shoulders and hips through a few easy circles before you load anything.',
];

export const NECK_BLOCK: readonly ProgramExercise[] = [
  {
    exerciseId: 'neck-ext',
    sets: 2,
    reps: [12, 20],
    note: 'Head weight only for the first 2-3 weeks',
  },
  {
    exerciseId: 'neck-flex',
    sets: 2,
    reps: [12, 20],
    note: 'Head weight only for the first 2-3 weeks',
  },
  {
    exerciseId: 'neck-side',
    sets: 2,
    reps: [12, 15],
    note: 'Per side',
  },
  {
    exerciseId: 'shrug',
    sets: 3,
    reps: [10, 15],
  },
];

export const PROGRAMS: readonly Program[] = [
  {
    id: 1,
    name: 'Beginner',
    months: [0, 6],
    blurb: 'Upper/lower split, four days a week. Learn the lifts, build a base and get used to eating 2,800 kcal.',
    weekdays: {
      '1': 'u1',
      '2': 'l1',
      '4': 'u2',
      '5': 'l2',
    },
    days: {
      u1: {
        title: 'Upper 1',
        focus: 'Chest and back emphasis',
        neck: true,
        exercises: [
          {
            exerciseId: 'bench',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'lat-pulldown',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'incline-db-press',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'cable-row',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'db-curl',
            sets: 2,
            reps: [10, 12],
          },
          {
            exerciseId: 'pushdown',
            sets: 2,
            reps: [10, 12],
          },
          {
            exerciseId: 'assisted-pullup',
            sets: 2,
            reps: [4, 8],
            note: 'Finisher: or slow negative pull-ups',
          },
        ],
      },
      l1: {
        title: 'Lower 1',
        focus: 'Squat and hinge',
        neck: false,
        exercises: [
          {
            exerciseId: 'goblet',
            sets: 3,
            reps: [8, 10],
            note: 'Use the goblet squat or leg press for the first 2-3 weeks, then switch to the barbell squat',
          },
          {
            exerciseId: 'rdl',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'leg-curl',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'calf',
            sets: 3,
            reps: [12, 15],
          },
          {
            exerciseId: 'plank',
            sets: 3,
            reps: [30, 45],
            note: 'Seconds',
          },
        ],
      },
      u2: {
        title: 'Upper 2',
        focus: 'Shoulders and arms emphasis',
        neck: true,
        exercises: [
          {
            exerciseId: 'db-press',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'neutral-pulldown',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'lateral',
            sets: 3,
            reps: [12, 15],
          },
          {
            exerciseId: 'one-arm-row',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'cable-fly',
            sets: 2,
            reps: [12, 15],
          },
          {
            exerciseId: 'hammer',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'overhead-ext',
            sets: 2,
            reps: [10, 12],
          },
          {
            exerciseId: 'face-pull',
            sets: 2,
            reps: [15, 15],
          },
          {
            exerciseId: 'assisted-pullup',
            sets: 2,
            reps: [4, 8],
            note: 'Finisher: or slow negative pull-ups',
          },
        ],
      },
      l2: {
        title: 'Lower 2',
        focus: 'Quads, glutes and core',
        neck: false,
        exercises: [
          {
            exerciseId: 'leg-press',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'hip-thrust',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'lunge',
            sets: 2,
            reps: [10, 10],
            note: 'Per leg',
          },
          {
            exerciseId: 'leg-ext',
            sets: 2,
            reps: [12, 15],
          },
          {
            exerciseId: 'knee-raise',
            sets: 3,
            reps: [10, 15],
          },
        ],
      },
    },
    rules: [
      'Warm up with 5 minutes on a bike or walking, then 1-2 light sets of the first exercise.',
      'Spend the first two weeks on light weights and technique. Film your squat and Romanian deadlift, or ask a gym trainer to check your form once.',
      'Stop each set 1-3 reps before you cannot do another rep with good form.',
      'Rest 2-3 minutes after big lifts and 60-90 seconds after small ones.',
      'Add weight when you reach the top of the rep range on every set: 2.5 kg for upper-body lifts, 5 kg for squat and Romanian deadlift.',
      'Write down every workout and try to beat the last one by one rep or a small weight.',
      'Keep cardio to two easy 20-minute walks a week so you do not burn your surplus.',
      'If a week only allows three sessions, skip Lower 2 for that week rather than shortening every day.',
    ],
  },
  {
    id: 2,
    name: 'Intermediate',
    months: [6, 18],
    blurb:
      'Same four-day schedule with more sets, heavier weights and more exercises. Chest, back width, side shoulders and biceps get priority.',
    weekdays: {
      '1': 'u1',
      '2': 'l1',
      '4': 'u2',
      '5': 'l2',
    },
    days: {
      u1: {
        title: 'Upper 1',
        focus: 'Heavier',
        neck: true,
        exercises: [
          {
            exerciseId: 'bench',
            sets: 4,
            reps: [6, 8],
          },
          {
            exerciseId: 'pullup',
            sets: 4,
            reps: [6, 10],
            note: 'Use the lat pulldown until you can do 10 clean pull-ups',
          },
          {
            exerciseId: 'ohp',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'barbell-row',
            sets: 3,
            reps: [8, 10],
            note: 'Or chest-supported row',
          },
          {
            exerciseId: 'incline-curl',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'pushdown',
            sets: 3,
            reps: [10, 12],
          },
        ],
      },
      l1: {
        title: 'Lower 1',
        focus: 'Squat day',
        neck: false,
        exercises: [
          {
            exerciseId: 'squat',
            sets: 4,
            reps: [6, 8],
          },
          {
            exerciseId: 'rdl',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'leg-press',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'leg-curl',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'calf',
            sets: 4,
            reps: [10, 15],
          },
          {
            exerciseId: 'leg-raise',
            sets: 3,
            reps: [10, 15],
          },
        ],
      },
      u2: {
        title: 'Upper 2',
        focus: 'More volume',
        neck: true,
        exercises: [
          {
            exerciseId: 'incline-db-press',
            sets: 4,
            reps: [8, 12],
          },
          {
            exerciseId: 'neutral-pulldown',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'cable-row',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'low-high-fly',
            sets: 3,
            reps: [12, 15],
          },
          {
            exerciseId: 'lateral',
            sets: 4,
            reps: [12, 20],
          },
          {
            exerciseId: 'face-pull',
            sets: 3,
            reps: [15, 20],
            note: 'Or reverse pec deck',
          },
          {
            exerciseId: 'ez-curl',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'hammer',
            sets: 2,
            reps: [10, 12],
          },
        ],
      },
      l2: {
        title: 'Lower 2',
        focus: 'Hinge and quads',
        neck: false,
        exercises: [
          {
            exerciseId: 'deadlift',
            sets: 3,
            reps: [5, 5],
          },
          {
            exerciseId: 'hack',
            sets: 3,
            reps: [8, 10],
            note: 'Or front squat or walking lunge',
          },
          {
            exerciseId: 'hip-thrust',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'leg-ext',
            sets: 3,
            reps: [12, 15],
          },
          {
            exerciseId: 'calf-seated',
            sets: 3,
            reps: [12, 15],
          },
          {
            exerciseId: 'cable-crunch',
            sets: 3,
            reps: [12, 15],
          },
        ],
      },
    },
    rules: [
      'Use the same progression: when you hit the top of the rep range on every set, add weight.',
      'Take an easy deload week every 6-8 weeks: same exercises, about 40% fewer sets and slightly lighter weights.',
      'Take only the last set of isolation exercises (curls, lateral raises, flys) to 0-1 reps from failure. Keep big lifts 1-2 reps short of failure.',
      'Raise calories by about 150-200 kcal for every 5 kg you gain.',
    ],
  },
  {
    id: 3,
    name: 'Advanced and cut',
    months: [18, 36],
    blurb: 'A five-day split that gives weak areas more weekly volume, then an 8-12 week cut to show your abs.',
    weekdays: {
      '1': 'push',
      '2': 'pull',
      '3': 'legs',
      '5': 'upper',
      '6': 'arms',
    },
    days: {
      push: {
        title: 'Push',
        focus: 'Chest, shoulders, triceps',
        neck: true,
        exercises: [
          {
            exerciseId: 'incline-bb-press',
            sets: 4,
            reps: [6, 10],
          },
          {
            exerciseId: 'db-bench',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'ohp',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'cable-fly',
            sets: 3,
            reps: [12, 15],
          },
          {
            exerciseId: 'lateral',
            sets: 4,
            reps: [12, 20],
          },
          {
            exerciseId: 'pushdown',
            sets: 3,
            reps: [10, 12],
          },
        ],
      },
      pull: {
        title: 'Pull',
        focus: 'Back and biceps',
        neck: false,
        exercises: [
          {
            exerciseId: 'pullup',
            sets: 4,
            reps: [6, 10],
            note: 'Weighted when you can',
          },
          {
            exerciseId: 'barbell-row',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'lat-pulldown',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'cable-row',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'rear-delt',
            sets: 3,
            reps: [15, 20],
          },
          {
            exerciseId: 'ez-curl',
            sets: 3,
            reps: [8, 12],
          },
        ],
      },
      legs: {
        title: 'Legs',
        focus: 'Quads, hamstrings, calves',
        neck: false,
        exercises: [
          {
            exerciseId: 'squat',
            sets: 4,
            reps: [6, 8],
          },
          {
            exerciseId: 'rdl',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'leg-press',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'leg-curl',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'calf',
            sets: 4,
            reps: [10, 15],
          },
        ],
      },
      upper: {
        title: 'Upper',
        focus: 'Chest, back, shoulders and your weakest area',
        neck: true,
        exercises: [
          {
            exerciseId: 'bench',
            sets: 4,
            reps: [6, 8],
          },
          {
            exerciseId: 'barbell-row',
            sets: 4,
            reps: [6, 8],
          },
          {
            exerciseId: 'db-press',
            sets: 3,
            reps: [8, 10],
          },
          {
            exerciseId: 'neutral-pulldown',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'low-high-fly',
            sets: 3,
            reps: [12, 15],
            note: 'Swap for extra sets of whichever area is weakest',
          },
        ],
      },
      arms: {
        title: 'Arms, shoulders and abs',
        focus: 'Pump day',
        neck: false,
        exercises: [
          {
            exerciseId: 'incline-curl',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'skull',
            sets: 3,
            reps: [8, 12],
          },
          {
            exerciseId: 'lateral',
            sets: 4,
            reps: [12, 20],
          },
          {
            exerciseId: 'hammer',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'overhead-ext',
            sets: 3,
            reps: [10, 12],
          },
          {
            exerciseId: 'leg-raise',
            sets: 3,
            reps: [10, 15],
          },
          {
            exerciseId: 'cable-crunch',
            sets: 3,
            reps: [12, 15],
          },
        ],
      },
    },
    rules: [
      'Give priority muscles 12-20 hard sets a week and keep the others at 8-12.',
      'Vary the angle or grip every 8-12 weeks, but keep the main lifts the same so you can track progress.',
      'Keep deloading every 6-8 weeks.',
      'The cut (last 8-12 weeks): calories about 400-500 kcal below maintenance, aiming to lose 0.3-0.5 kg a week, protein 2.0-2.2 g per kg, keep lifting heavy.',
      'Add 2-3 easy walks of 30-40 minutes a week instead of hard cardio. Stop at about 10-12% body fat.',
    ],
  },
];
