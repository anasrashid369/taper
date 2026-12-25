'use client';
import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { saveExerciseSets } from './actions';
import { MAX_SETS, repsField, weightField } from './workout-fields';
import type { SheetExercise } from './workout-model';

const range = (r: readonly [number, number]) => (r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`);

/** One exercise of the workout: a row per set, saved together. Works before JavaScript loads. */
export function ExerciseCard({ dayId, ex }: { dayId: string; ex: SheetExercise }) {
  const [count, setCount] = useState(ex.rows.length);
  const [state, formAction, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(saveExerciseSets(fd)), null);
  const id = `ex-${ex.exerciseId}`;
  const bad = state?.ok === false ? Object.keys(state.fieldErrors ?? {}) : [];
  const repsLabel = ex.timed ? 'Seconds' : 'Reps';
  const cols = ex.weightLabel ? 'grid-cols-[3.25rem_minmax(0,1fr)_minmax(0,1fr)]' : 'grid-cols-[3.25rem_minmax(0,1fr)]';

  return (
    <section aria-labelledby={`${id}-h`} className="rounded-card border border-rule bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-h`} className="font-semibold">
          {ex.name}
        </h2>
        <span className="text-sm text-muted tabular">
          {ex.sets} × {range(ex.reps)}
          {ex.timed ? ' s' : ''}
        </span>
      </div>
      {ex.note && <p className="mt-1 text-sm text-muted">{ex.note}</p>}
      <p className="mt-2 text-sm text-muted">
        {ex.last ? (
          <>
            Last time: <span className="text-ink tabular">{ex.last}</span>. {ex.tip}
          </>
        ) : (
          'First time logging this. Pick a weight you can lift for the top of the range with good form.'
        )}
      </p>

      <form action={formAction} className="mt-4">
        <input type="hidden" name="dayId" value={dayId} />
        <input type="hidden" name="exerciseId" value={ex.exerciseId} />
        <input type="hidden" name="count" value={count} />
        <div role="group" aria-label={`${ex.name} sets`} className="space-y-2">
          <div className={`grid ${cols} gap-2 text-xs text-muted`} aria-hidden>
            <span>Set</span>
            {ex.weightLabel && <span>{ex.weightLabel}</span>}
            <span>{repsLabel}</span>
          </div>
          {Array.from({ length: count }, (_, i) => {
            const row = ex.rows[i];
            return (
              <div key={i} className={`grid ${cols} items-center gap-2`}>
                <span className="text-sm text-muted tabular">{i + 1}</span>
                {ex.weightLabel && (
                  <Input
                    name={weightField(i)}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={0}
                    max={400}
                    defaultValue={row?.weightKg ?? undefined}
                    aria-label={`Set ${i + 1} ${ex.weightLabel.toLowerCase()}`}
                    aria-invalid={bad.includes(weightField(i)) || undefined}
                    aria-describedby={`${id}-msg`}
                  />
                )}
                <Input
                  name={repsField(i)}
                  type="number"
                  inputMode="numeric"
                  step={1}
                  min={0}
                  max={ex.timed ? 600 : 100}
                  placeholder={String(ex.reps[1])}
                  defaultValue={row?.reps ?? undefined}
                  aria-label={`Set ${i + 1} ${repsLabel.toLowerCase()}`}
                  aria-invalid={bad.includes(repsField(i)) || undefined}
                  aria-describedby={`${id}-msg`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? 'Saving' : 'Save sets'}
          </Button>
          {count < MAX_SETS && (
            <Button variant="ghost" size="sm" onClick={() => setCount((c) => Math.min(MAX_SETS, c + 1))}>
              Add a set
            </Button>
          )}
        </div>
        <p id={`${id}-msg`} role="status" className={`mt-2 min-h-5 text-sm ${state?.ok ? 'text-good' : 'text-bad'}`}>
          {state ? (state.ok ? state.message : state.error) : ''}
        </p>
      </form>
    </section>
  );
}
