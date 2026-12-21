'use server';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { safeAction, UserFacingError } from '@/server/actions/safe-action';
import { AdviceNotFoundError } from '@/server/services/plan-service';

const kg = z.coerce.number({ message: 'Enter your weight in kg.' }).min(25, 'That looks too low. Enter kg, not lb.').max(250, 'That looks too high. Enter kg.');

export const logWeight = safeAction(z.object({ kg }), async ({ kg }, { user, services, today }) => {
  await services.repos.body.logWeight(user.id, today, Math.round(kg * 10) / 10);
  refresh();
  return { ok: true, message: `Logged ${kg} kg for today.` };
});

export const logSleep = safeAction(z.object({ hours: z.coerce.number({ message: 'Enter hours slept.' }).min(0).max(16, 'Enter between 0 and 16 hours.') }), async ({ hours }, { user, services, today }) => {
  await services.repos.body.logSleep(user.id, today, hours);
  refresh();
  return { ok: true, message: `Logged ${hours} hours of sleep.` };
});

const adviceId = z.object({ id: z.string().min(1).max(64) });

export const actOnAdvice = safeAction(adviceId, async ({ id }, { user, services, today }) => {
  try {
    const { log, advice } = await services.plan.act(user.id, id, today);
    refresh();
    return { ok: true, message: log ?? advice.action?.label ?? 'Done.' };
  } catch (e) {
    if (e instanceof AdviceNotFoundError) throw new UserFacingError('That suggestion has already been handled. The page is up to date now.');
    throw e;
  }
});

export const dismissAdvice = safeAction(adviceId, async ({ id }, { user, services, today }) => {
  await services.plan.dismiss(user.id, id, today);
  refresh();
  return { ok: true, message: 'Hidden for a week.' };
});
