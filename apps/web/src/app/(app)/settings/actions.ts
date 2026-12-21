'use server';
import { refresh } from 'next/cache';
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
