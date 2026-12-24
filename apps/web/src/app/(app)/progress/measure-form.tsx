'use client';
import { useActionState } from 'react';
import { MEASUREMENT_SITES, SITE_INFO, type Measurement } from '@taper/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { saveMeasurement } from './actions';

/** The tape form in a sheet, opened from a button. Saving closes it and confirms in a toast. */
export function TapeSheet({ today, primary = false }: { today: Measurement | null; primary?: boolean }) {
  return (
    <Sheet
      title={today ? "Today's tape check" : 'Add a tape check'}
      description="Measure in the morning before breakfast, at the same spots each time. Leave out any site you skip."
      trigger={(open) => (
        <Button variant={primary ? 'primary' : 'secondary'} onClick={open}>
          {today ? "Edit today's check" : 'Add a tape check'}
        </Button>
      )}
    >
      {(close) => <MeasureForm today={today} onSaved={close} />}
    </Sheet>
  );
}

/** Five optional fields: people skip a site now and then, and a partial check is still useful. */
export function MeasureForm({ today, onSaved }: { today: Measurement | null; onSaved?: () => void }) {
  const toast = useToast();
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => {
    const r = await reach(saveMeasurement(fd));
    if (r.ok) {
      toast(r.message ?? 'Saved.', 'good');
      onSaved?.();
    }
    return r;
  }, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="space-y-5" noValidate>
      <div className="grid gap-4">
        {MEASUREMENT_SITES.map((site) => {
          const id = `cm-${site}`;
          const error = errors?.[site]?.[0];
          return (
            <div key={site} className="space-y-1.5">
              <label htmlFor={id} className="block text-sm font-medium">
                {SITE_INFO[site].label}
              </label>
              <div className="relative">
                <Input id={id} name={site} type="number" inputMode="decimal" step="0.1" min={10} max={200} defaultValue={today?.cm[site]} aria-invalid={error ? true : undefined} aria-describedby={`${id}-hint`} className="pr-10 tabular" />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">cm</span>
              </div>
              <p id={`${id}-hint`} className={`text-xs ${error ? 'text-bad' : 'text-muted'}`}>
                {error ?? SITE_INFO[site].how}
              </p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-5">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : today ? "Update today's check" : 'Save measurements'}
        </Button>
        <p role="status" className="text-sm text-bad">
          {/* Field errors are shown under their field; only the rest goes here. Success is a toast. */}
          {state && !state.ok ? (errors ? 'Check the highlighted measurement.' : state.error) : ''}
        </p>
      </div>
    </form>
  );
}
