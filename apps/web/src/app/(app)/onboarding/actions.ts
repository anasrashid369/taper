'use server';
import { redirect } from 'next/navigation';
import { GOAL_INFO, GOALS, targetsFor } from '@taper/core';
import { z } from 'zod';
import { safeAction } from '@/server/actions/safe-action';
import { isTimeZone, todayIn } from '@/server/clock';

export const completeOnboarding = safeAction(
  z.object({
    goal: z.enum(GOALS, { message: 'Pick what you are training for.' }),
    sex: z.enum(['male', 'female'], { message: 'Pick one: it changes the calorie formula.' }),
    age: z.coerce.number({ message: 'Enter your age.' }).int('Enter your age in whole years.').min(14, 'Taper is for ages 14 and up.').max(90, 'Enter your age in years.'),
    heightCm: z.coerce.number({ message: 'Enter your height.' }).min(120, 'Enter your height in cm.').max(230, 'Enter your height in cm.'),
    weightKg: z.coerce.number({ message: 'Enter your weight.' }).min(30, 'Enter your weight in kg.').max(250, 'Enter your weight in kg.'),
    goalWeightKg: z.coerce.number().min(30).max(250).optional().or(z.literal('').transform(() => undefined)),
    startDate: z.iso.date({ message: 'Pick the day you start training.' }),
    lowFatMeals: z.literal('on').optional().transform((v) => v === 'on'),
    timezone: z.string().refine(isTimeZone, 'Unknown time zone.').catch('UTC'),
  }),
  async (input, { user, services }) => {
    // "Today" in the zone being saved, not the old default: just after midnight they are different days.
    const today = todayIn(input.timezone);
    const targets = targetsFor(input.goal, input, { lowFatMeals: input.lowFatMeals });
    await services.repos.profiles.update(user.id, {
      goal: input.goal,
      sex: input.sex,
      birthYear: Number(today.slice(0, 4)) - input.age,
      heightCm: input.heightCm,
      lowFatMeals: input.lowFatMeals,
      startWeightKg: input.weightKg,
      goalWeightKg: input.goalWeightKg ?? null,
      startDate: input.startDate,
      timezone: input.timezone,
      ...targets,
      onboarded: true,
    });
    await services.repos.body.logWeight(user.id, today, input.weightKg);
    await services.repos.coach.log(user.id, today, `Plan created for "${GOAL_INFO[input.goal].label}": ${targets.kcal} kcal and ${targets.protein} g protein a day.`);
    redirect('/today');
  },
);
