'use client';
import { lazy, Suspense, useActionState, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Input } from '@/components/ui/field';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { saveExerciseSets } from './actions';
import { MAX_SETS, repsField, weightField } from './workout-fields';
import type { SheetExercise } from './workout-model';

/** Only downloaded when the camera sheet opens. */
const RepCamera = lazy(() => import('./rep-camera'));

const range = (r: readonly [number, number]) => (r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`);

/** One exercise of the workout: a row per set, saved together. Works before JavaScript loads. */
export function ExerciseCard({ dayId, ex, camera = false }: { dayId: string; ex: SheetExercise; camera?: boolean }) {
  const [count, setCount] = useState(ex.rows.length);
  const form = useRef<HTMLFormElement>(null);
  const [prefill, setPrefill] = useState<{ row: number; reps: number } | null>(null);
  const [cameraNote, setCameraNote] = useState('');

  // Counted reps go into a set's reps box, never straight into the log: the lifter checks them and saves.
  useEffect(() => {
    if (!prefill) return;
    const input = form.current?.elements.namedItem(repsField(prefill.row));
    if (!(input instanceof HTMLInputElement)) return;
    input.value = String(prefill.reps);
    input.focus();
    setCameraNote(`The camera counted ${prefill.reps} full rep${prefill.reps === 1 ? '' : 's'} into set ${prefill.row + 1}. Check it, change it if needed, then save.`);
    setPrefill(null);
  }, [prefill, count]);

  const fillCounted = (reps: number) => {
    const inputs = Array.from({ length: count }, (_, i) => form.current?.elements.namedItem(repsField(i)));
    const empty = inputs.findIndex((el) => el instanceof HTMLInputElement && el.value === '');
    if (empty >= 0) return setPrefill({ row: empty, reps });
    if (count < MAX_SETS) {
      setCount(count + 1);
      return setPrefill({ row: count, reps });
    }
    setCameraNote(`The camera counted ${reps} reps, but every set is filled. Type it in where it belongs.`);
  };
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

      <form ref={form} action={formAction} className="mt-4">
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
          {camera && (
            <Sheet
              title="Count reps with the camera"
              description="Prop your phone up 2–3 metres away, side-on or facing you, with your whole body in view."
              trigger={(open) => (
                <Button variant="ghost" size="sm" onClick={open}>
                  Count with camera <span className="text-xs font-medium text-warn">Experimental</span>
                </Button>
              )}
            >
              {(close) => (
                <Suspense fallback={<p className="text-sm text-muted">Loading the camera counter…</p>}>
                  <RepCamera
                    onUse={(reps) => {
                      close();
                      fillCounted(reps);
                    }}
                  />
                </Suspense>
              )}
            </Sheet>
          )}
        </div>
        {cameraNote && <p className="mt-2 text-sm text-muted">{cameraNote}</p>}
        <p id={`${id}-msg`} role="status" className={`mt-2 min-h-5 text-sm ${state?.ok ? 'text-good' : 'text-bad'}`}>
          {state ? (state.ok ? state.message : state.error) : ''}
        </p>
      </form>
    </section>
  );
}
