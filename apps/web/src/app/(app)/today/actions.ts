'use server';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { safeAction, UserFacingError } from '@/server/actions/safe-action';
import { AdviceNotFoundError, PlanService, UndoConflictError, type PlanSnapshot, type UndoRecord } from '@/server/services/plan-service';
import { openUndo, sealUndo } from '@/server/undo-token';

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

const kcal = (n: number) => `${n.toLocaleString('en-US')} kcal`;

/** Says what actually changed, in the same words the screen uses. */
function confirmation({ before }: UndoRecord, after: PlanSnapshot, log: string | null, fallback: string): string {
  if (after.kcal !== before.kcal) {
    const d = after.kcal - before.kcal;
    return `Target ${d > 0 ? 'raised' : 'lowered'} by ${Math.abs(d)} kcal, to ${kcal(after.kcal)}.`;
  }
  return log ?? fallback;
}

/** Both the change and its history line are saved in one transaction, so Undo always has both to remove. */
export const actOnAdvice = safeAction(adviceId, async ({ id }, { user, services, today }) => {
  try {
    const { log, advice, after, undo } = await services.transaction((repos) => new PlanService(repos).act(user.id, id, today));
    refresh();
    return { ok: true, message: confirmation(undo, after, log, advice.action?.label ?? 'Done.'), data: { undo: sealUndo(undo) } };
  } catch (e) {
    if (e instanceof AdviceNotFoundError) throw new UserFacingError('That suggestion has already been handled. The page is up to date now.');
    throw e;
  }
});

export const dismissAdvice = safeAction(adviceId, async ({ id }, { user, services, today }) => {
  const undo = await services.transaction((repos) => new PlanService(repos).dismiss(user.id, id, today));
  refresh();
  return { ok: true, message: 'Hidden for a week.', data: { undo: sealUndo(undo) } };
});

export const undoPlanChange = safeAction(z.object({ token: z.string().min(1).max(4096) }), async ({ token }, { user, services }) => {
  const opened = openUndo(token, user.id);
  if (!opened.ok) throw new UserFacingError(opened.reason === 'expired' ? 'Undo is only available for 10 minutes. Change it in Plan instead.' : 'That Undo is no longer valid. The page is up to date now.');
  try {
    await services.transaction((repos) => new PlanService(repos).undo(opened.record));
  } catch (e) {
    if (e instanceof UndoConflictError) throw new UserFacingError('Your plan changed after this, so it can no longer be undone. Change it in Plan instead.');
    throw e;
  } finally {
    refresh();
  }
  return { ok: true, message: 'Undone. Your plan is back as it was.' };
});
