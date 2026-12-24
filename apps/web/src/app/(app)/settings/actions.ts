'use server';
import { refresh } from 'next/cache';
import { fatAndCarbs, GOAL_INFO, GOALS, targetsFor } from '@taper/core';
import { z } from 'zod';
import { safeAction } from '@/server/actions/safe-action';

const int = (min: number, max: number, what: string) => z.coerce.number({ message: `Enter ${what}.` }).int().min(min, `${what} must be at least ${min}.`).max(max, `${what} must be at most ${max}.`);

export const saveTargets = safeAction(
  z.object({ kcal: int(1200, 6000, 'Calories'), protein: int(40, 400, 'Protein'), fat: int(20, 250, 'Fat'), carbs: int(50, 900, 'Carbs'), kcalStep: int(50, 400, 'Calorie step') }),
  async (t, { user, services, today }) => {
    const before = await services.repos.profiles.get(user.id);
    await services.repos.profiles.update(user.id, t);
    if (before.kcal !== t.kcal) await services.repos.coach.log(user.id, today, `Calorie target set to ${t.kcal} kcal by hand.`);
    refresh();
    return { ok: true, message: 'Targets saved.' };
  },
);

export const changeGoal = safeAction(
  z.object({ goal: z.enum(GOALS, { message: 'Pick a goal.' }) }),
  async ({ goal }, { user, services, today }) => {
    const p = await services.repos.profiles.get(user.id);
    if (p.goal === goal) return { ok: true, message: 'That is already your goal.' };
    const weights = await services.repos.body.weights(user.id);
    const weightKg = weights.at(-1)?.kg ?? p.startWeightKg;
    const label = GOAL_INFO[goal].label;
    if (p.sex && p.birthYear && p.heightCm && weightKg) {
      const targets = targetsFor(goal, { sex: p.sex, age: Number(today.slice(0, 4)) - p.birthYear, heightCm: p.heightCm, weightKg }, { lowFatMeals: p.lowFatMeals });
      await services.repos.profiles.update(user.id, { goal, ...targets });
      await services.repos.coach.log(user.id, today, `Goal changed to "${label}": targets reset to ${targets.kcal} kcal and ${targets.protein} g protein.`);
    } else {
      // Older profiles have no age or sex: keep the targets and let the rules steer from here.
      await services.repos.profiles.update(user.id, { goal });
      await services.repos.coach.log(user.id, today, `Goal changed to "${label}".`);
    }
    refresh();
    return { ok: true, message: `Goal set to ${label}.` };
  },
);

export const saveMealPrefs = safeAction(
  z.object({ lowFatMeals: z.enum(['on', 'off']).transform((v) => v === 'on') }),
  async ({ lowFatMeals }, { user, services, today }) => {
    const p = await services.repos.profiles.get(user.id);
    if (p.lowFatMeals === lowFatMeals) return { ok: true, message: 'Nothing to change.' };
    // Same calories and protein: only the split between fat and carbohydrate moves.
    const weights = await services.repos.body.weights(user.id);
    const weightKg = weights.at(-1)?.kg ?? p.startWeightKg ?? 70;
    const split = fatAndCarbs(p.kcal, p.protein, weightKg, { lowFatMeals });
    await services.repos.profiles.update(user.id, { lowFatMeals, ...split });
    await services.repos.coach.log(
      user.id,
      today,
      lowFatMeals ? `Low-fat meals on: fat set to ${split.fat} g a day, at most about 20 g a meal.` : `Low-fat meals off: fat set to ${split.fat} g a day.`,
    );
    refresh();
    return { ok: true, message: lowFatMeals ? `Fat target is now ${split.fat} g, carbs ${split.carbs} g.` : `Fat target is back to ${split.fat} g.` };
  },
);
