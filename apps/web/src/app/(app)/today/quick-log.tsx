'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';

type Action = (raw: unknown) => Promise<ActionResult>;

/** One-field log form (weight, sleep): progressively enhanced, works before JavaScript loads. */
export function QuickLog({ action, name, label, unit, step, placeholder, defaultValue, idPrefix = 'quick' }: { action: Action; name: string; label: string; unit: string; step: string; placeholder: string; defaultValue?: number | undefined; idPrefix?: string }) {
  const [state, formAction, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(action(fd)), null);
  const id = `${idPrefix}-${name}`;
  return (
    <form action={formAction} className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input id={id} name={name} type="number" inputMode="decimal" step={step} placeholder={placeholder} defaultValue={defaultValue} required aria-invalid={state?.ok === false || undefined} aria-describedby={`${id}-msg`} className="pr-10 tabular" />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">{unit}</span>
        </div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? 'Saving' : 'Log'}
        </Button>
      </div>
      <p id={`${id}-msg`} role="status" className={`min-h-5 text-sm ${state?.ok ? 'text-good' : 'text-bad'}`}>
        {state ? (state.ok ? state.message : state.error) : ''}
      </p>
    </form>
  );
}
