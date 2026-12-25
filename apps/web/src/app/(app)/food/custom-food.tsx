'use client';
import { useActionState, useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, inputClass } from '@/components/ui/field';
import { useToastApi } from '@/components/ui/toast';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { logCustomFood } from './actions';
import { SLOTS } from './slots';

type Submitted = { result: ActionResult; values: Record<string, string> };

const FIELDS = [
  { name: 'kcal', label: 'Calories (kcal)', required: true },
  { name: 'protein', label: 'Protein (g)', required: true },
  { name: 'fat', label: 'Fat (g)', required: false },
  { name: 'carbs', label: 'Carbs (g)', required: false },
] as const;

/** For a food the table does not have: the values come from its label, for the amount eaten. */
export function CustomFood({ defaultSlot }: { defaultSlot: string }) {
  // React clears the form after every submission; after a failed one, the submitted values come back as defaults.
  const [last, action, pending] = useActionState(
    async (_: Submitted | null, fd: FormData): Promise<Submitted> => ({ result: await reach(logCustomFood(fd)), values: Object.fromEntries(fd) as Record<string, string> }),
    null,
  );
  const state = last?.result ?? null;
  const kept = (f: string) => (state?.ok === false ? last?.values[f] : undefined);
  const toast = useToastApi();
  const id = useId();
  const handled = useRef<ActionResult | null>(null);

  useEffect(() => {
    if (!state?.ok || handled.current === state) return;
    handled.current = state;
    toast.push(state.message ?? 'Added.', 'good');
  }, [state, toast]);

  const err = (f: string) => (state?.ok === false ? state.fieldErrors?.[f]?.[0] : undefined);
  const general = state?.ok === false && !state.fieldErrors ? state.error : undefined;

  return (
    <form action={action} className="space-y-4" noValidate>
      <p className="text-sm text-muted">Enter the values for the amount you ate, from the label or recipe. Fat and carbs count as 0 if left blank.</p>
      <Field label="Food" htmlFor={`${id}-name`} error={err('name')}>
        <Input id={`${id}-name`} name="name" defaultValue={kept('name')} maxLength={80} placeholder="Chicken karahi, half plate" aria-invalid={err('name') ? true : undefined} />
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {FIELDS.map((f) => (
          <Field key={f.name} label={f.label} htmlFor={`${id}-${f.name}`} error={err(f.name)}>
            <Input id={`${id}-${f.name}`} name={f.name} defaultValue={kept(f.name)} type="number" inputMode="decimal" min="0" step="any" aria-required={f.required} aria-invalid={err(f.name) ? true : undefined} />
          </Field>
        ))}
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-slot`} className="block text-sm font-medium">
          Meal
        </label>
        <select id={`${id}-slot`} name="slot" defaultValue={kept('slot') ?? defaultSlot} className={inputClass}>
          {SLOTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      {general && (
        <p className="text-sm text-bad" role="alert">
          {general}
        </p>
      )}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? 'Adding…' : 'Add my food'}
      </Button>
    </form>
  );
}
