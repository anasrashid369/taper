'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { saveTargets } from './actions';

const FIELDS = [
  ['kcal', 'Calories', 'kcal'],
  ['protein', 'Protein', 'g'],
  ['carbs', 'Carbs', 'g'],
  ['fat', 'Fat', 'g'],
  ['kcalStep', 'Adjustment step', 'kcal'],
] as const;

export function TargetsForm({ values }: { values: Record<(typeof FIELDS)[number][0], number> }) {
  const toast = useToast();
  // A save changes the values, and the page remounts this form with them (its key), which would wipe
  // an inline message. So success is confirmed in a toast; errors stay inline, where nothing remounts.
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => {
    const r = await reach(saveTargets(fd));
    if (r.ok) toast(r.message ?? 'Saved.', 'good');
    return r;
  }, null);
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k]?.[0] : undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {FIELDS.map(([name, label, unit]) => (
          <Field key={name} label={`${label} (${unit})`} htmlFor={name} error={err(name)} hint={name === 'kcalStep' ? 'How much the plan changes calories at a time.' : undefined}>
            <Input id={name} name={name} type="number" inputMode="numeric" defaultValue={values[name]} required className="tabular" aria-invalid={!!err(name)} />
          </Field>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save targets'}
        </Button>
        <p role="status" className="text-sm text-bad">
          {state && !state.ok ? state.error : ''}
        </p>
      </div>
    </form>
  );
}
