'use server';
import { refresh } from 'next/cache';
import { BULK_SHAKE, mealSlotAt, recipeMacros } from '@taper/core';
import { z } from 'zod';
import { safeAction } from '@/server/actions/safe-action';
import { timeIn } from '@/server/clock';

const round1 = (n: number) => Math.round(n * 10) / 10;

export const logShake = safeAction(z.object({}), async (_, { user, profile, services, today }) => {
  const m = recipeMacros(BULK_SHAKE.items);
  await services.repos.food.add(user.id, {
    date: today,
    slot: mealSlotAt(timeIn(profile.timezone)),
    name: BULK_SHAKE.name,
    foodId: null,
    amount: 1,
    unit: 'shake',
    kcal: round1(m.kcal),
    protein: round1(m.protein),
    fat: round1(m.fat),
    carbs: round1(m.carbs),
    source: 'custom',
  });
  refresh();
  return { ok: true, message: `Logged the shake: ${Math.round(m.kcal)} kcal, ${Math.round(m.protein)} g protein.` };
});
