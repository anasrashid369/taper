'use client';
import { useActionState, useMemo, useState, useSyncExternalStore } from 'react';
import { leanBulkTargets, toDayKey } from '@taper/core';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import type { ActionResult } from '@/server/actions/safe-action';
import { completeOnboarding } from './actions';

const noop = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function OnboardingForm() {
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => completeOnboarding(fd), null);
  const [weight, setWeight] = useState('');
  // The browser's zone; 'UTC' while rendering on the server.
  const tz = useSyncExternalStore(noop, browserTimeZone, () => 'UTC');
  const preview = useMemo(() => (Number(weight) >= 30 ? leanBulkTargets(Number(weight)) : null), [weight]);
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k]?.[0] : undefined);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="timezone" value={tz} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Height" htmlFor="heightCm" error={err('heightCm')}>
          <Input id="heightCm" name="heightCm" type="number" inputMode="numeric" placeholder="184" required aria-invalid={!!err('heightCm')} />
        </Field>
        <Field label="Weight this morning" htmlFor="weightKg" error={err('weightKg')} hint="In kg, before breakfast.">
          <Input id="weightKg" name="weightKg" type="number" inputMode="decimal" step="0.1" placeholder="59" required value={weight} onChange={(e) => setWeight(e.target.value)} aria-invalid={!!err('weightKg')} />
        </Field>
        <Field label="Goal weight (optional)" htmlFor="goalWeightKg" error={err('goalWeightKg')}>
          <Input id="goalWeightKg" name="goalWeightKg" type="number" inputMode="decimal" step="0.1" placeholder="68" />
        </Field>
        <Field label="First gym day" htmlFor="startDate" error={err('startDate')} hint="The plan counts weeks from here.">
          <Input id="startDate" name="startDate" type="date" required defaultValue={toDayKey(new Date())} aria-invalid={!!err('startDate')} />
        </Field>
      </div>

      <div className="rounded-xl border border-rule bg-sunk/60 p-4" aria-live="polite">
        <p className="font-mono text-[11px] tracking-wider text-muted uppercase">Your starting targets</p>
        {preview ? (
          <p className="mt-1">
            <strong className="font-mono">{preview.kcal.toLocaleString('en-US')} kcal</strong>, {preview.protein} g protein, {preview.carbs} g carbs and {preview.fat} g fat a day. That is about 300 kcal over maintenance: enough to build muscle without much fat. The plan adjusts it from your weigh-ins.
          </p>
        ) : (
          <p className="mt-1 text-muted">Enter your weight to see them.</p>
        )}
      </div>

      {state && !state.ok && !state.fieldErrors && (
        <p role="alert" className="text-sm text-bad">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? 'Building your plan…' : 'Build my plan'}
      </Button>
    </form>
  );
}
