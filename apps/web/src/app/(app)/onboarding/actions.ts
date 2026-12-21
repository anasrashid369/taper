'use server';
import { redirect } from 'next/navigation';
import { leanBulkTargets } from '@taper/core';
import { z } from 'zod';
import { safeAction } from '@/server/actions/safe-action';
import { isTimeZone } from '@/server/clock';

export const completeOnboarding = safeAction(
  z.object({
    heightCm: z.coerce.number({ message: 'Enter your height.' }).min(120, 'Enter your height in cm.').max(230, 'Enter your height in cm.'),
    weightKg: z.coerce.number({ message: 'Enter your weight.' }).min(30, 'Enter your weight in kg.').max(250, 'Enter your weight in kg.'),
    goalWeightKg: z.coerce.number().min(30).max(250).optional().or(z.literal('').transform(() => undefined)),
    startDate: z.iso.date({ message: 'Pick the day you start training.' }),
    timezone: z.string().refine(isTimeZone, 'Unknown time zone.').catch('UTC'),
  }),
  async (input, { user, services, today }) => {
    const targets = leanBulkTargets(input.weightKg);
    await services.repos.profiles.update(user.id, {
      heightCm: input.heightCm,
      startWeightKg: input.weightKg,
      goalWeightKg: input.goalWeightKg ?? null,
      startDate: input.startDate,
      timezone: input.timezone,
      ...targets,
      onboarded: true,
    });
    await services.repos.body.logWeight(user.id, today, input.weightKg);
    await services.repos.coach.log(user.id, today, `Plan created: ${targets.kcal} kcal and ${targets.protein} g protein a day.`);
    redirect('/today');
  },
);
