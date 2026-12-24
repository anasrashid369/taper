'use server';
import { refresh } from 'next/cache';
import { MEASUREMENT_SITES, type MeasurementSite } from '@taper/core';
import { z } from 'zod';
import { safeAction, UserFacingError } from '@/server/actions/safe-action';

/** Blank means "not measured this time". */
const cm = (min: number, max: number) =>
  z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : v), z.coerce.number({ message: 'Enter centimetres.' }).min(min, `Check the number: at least ${min} cm.`).max(max, `Check the number: at most ${max} cm.`).optional());

const LIMITS: Record<MeasurementSite, [number, number]> = { waist: [40, 200], chest: [50, 200], arm: [15, 70], shoulders: [70, 200], neck: [20, 70] };

export const saveMeasurement = safeAction(
  z.object(Object.fromEntries(MEASUREMENT_SITES.map((s) => [s, cm(...LIMITS[s])])) as Record<MeasurementSite, ReturnType<typeof cm>>),
  async (input, { user, services, today }) => {
    const entries = MEASUREMENT_SITES.flatMap((s) => (typeof input[s] === 'number' ? [[s, Math.round((input[s] as number) * 10) / 10] as const] : []));
    if (!entries.length) throw new UserFacingError('Enter at least one measurement.');
    await services.repos.body.logMeasurement(user.id, { date: today, cm: Object.fromEntries(entries) });
    refresh();
    return { ok: true, message: `Saved ${entries.length} measurement${entries.length === 1 ? '' : 's'} for today.` };
  },
);

