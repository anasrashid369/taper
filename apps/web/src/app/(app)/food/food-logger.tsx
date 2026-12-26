'use client';
import { macrosForGrams, resolvePortion, searchFoods, type TableFood } from '@taper/core';
import { FOOD_TABLE } from '@taper/core/food-table';
import { lazy, Suspense, useActionState, useDeferredValue, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, inputClass } from '@/components/ui/field';
import { useToastApi } from '@/components/ui/toast';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { logTableFood } from './actions';
import { SLOTS } from './slots';

/** Experimental, behind MEAL_CAMERA; only downloaded when opened. */
const MealCamera = lazy(() => import('./meal-camera'));

const n = (v: number) => Math.round(v).toLocaleString('en-US');

/** Search the sourced table, pick a serving, add it. Nutrition shown here is a preview; the server works it out again. */
export function FoodLogger({ defaultSlot, mealCamera = false }: { defaultSlot: string; mealCamera?: boolean }) {
  const [camera, setCamera] = useState(false);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const [food, setFood] = useState<TableFood | null>(null);
  const results = food ? [] : searchFoods(deferred, FOOD_TABLE, 8);
  const searchId = useId();
  const search = useRef<HTMLInputElement>(null);
  const toast = useToastApi();

  // The search box only exists again once the picker or the camera has gone: focus it after that render.
  const refocus = useRef(false);
  useEffect(() => {
    if (food || camera || !refocus.current) return;
    refocus.current = false;
    search.current?.focus();
  }, [food, camera]);

  const done = (message?: string) => {
    if (message) toast.push(message, 'good');
    refocus.current = true;
    setFood(null);
    setQuery('');
  };

  return (
    <section aria-labelledby="add-h" className="rounded-card border border-rule bg-surface p-4 sm:p-5">
      <h2 id="add-h" className="font-semibold">
        Add food
      </h2>
      {food ? (
        <Picker key={food.id} food={food} defaultSlot={defaultSlot} onCancel={() => done()} onAdded={done} />
      ) : camera ? (
        <Suspense fallback={<p className="mt-3 text-sm text-muted">Loading the meal camera…</p>}>
          <MealCamera
            onPick={(f) => {
              setCamera(false);
              setFood(f);
            }}
            onClose={() => {
              setCamera(false);
              refocus.current = true;
            }}
          />
        </Suspense>
      ) : (
        <div className="mt-3">
          <label htmlFor={searchId} className="block text-sm font-medium">
            Search
          </label>
          <Input
            ref={search}
            id={searchId}
            type="search"
            autoComplete="off"
            placeholder="roti, dahi, chicken curry…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mt-1.5"
            aria-describedby={`${searchId}-count`}
          />
          {mealCamera && (
            <button type="button" onClick={() => setCamera(true)} className="mt-2 text-sm font-medium underline">
              Or guess from a photo (experimental)
            </button>
          )}
          <p id={`${searchId}-count`} className="sr-only" aria-live="polite">
            {deferred.trim() ? `${results.length} ${results.length === 1 ? 'food' : 'foods'} found` : ''}
          </p>
          {deferred.trim() && (
            <ul className="mt-3 divide-y divide-rule rounded-[10px] border border-rule">
              {results.length === 0 ? (
                <li className="p-3 text-sm text-muted">Not in the list. Add it as your own food below, with the values from its label.</li>
              ) : (
                results.map((f) => (
                  <li key={f.id}>
                    <button type="button" onClick={() => setFood(f)} className="flex w-full items-baseline justify-between gap-3 px-3 py-2.5 text-left hover:bg-raised/60">
                      <span className="font-medium">{f.name}</span>
                      <span className="shrink-0 text-sm text-muted tabular">{n(f.per100g.kcal)} kcal / 100 g</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function Picker({ food, defaultSlot, onCancel, onAdded }: { food: TableFood; defaultSlot: string; onCancel: () => void; onAdded: (message: string) => void }) {
  const [serving, setServing] = useState(food.defaultPortion >= 0 ? String(food.defaultPortion) : 'g');
  const [amount, setAmount] = useState(serving === 'g' ? '100' : '1');
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(logTableFood(fd)), null);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);
  const handled = useRef<ActionResult | null>(null);
  useEffect(() => {
    if (!state?.ok || handled.current === state) return; // each result once, however often this re-renders
    handled.current = state;
    onAdded(state.message ?? 'Added.');
  }, [state, onAdded]);

  const value = Number(amount);
  const resolved = resolvePortion(food, serving === 'g' ? { kind: 'grams', grams: value } : { kind: 'portion', index: Number(serving), quantity: value });
  const m = resolved.ok ? macrosForGrams(food, resolved.grams) : null;
  // A refusal is about the amount that was sent: once it is changed, the live preview speaks instead.
  const [sent, setSent] = useState<string | null>(null);
  const error = state?.ok === false && (sent === amount || !state.fieldErrors?.amount) ? state.error : undefined;

  return (
    <form action={action} onSubmit={() => setSent(amount)} className="mt-3 space-y-4" noValidate>
      <input type="hidden" name="foodId" value={food.id} />
      <div>
        <h3 ref={heading} tabIndex={-1} className="display text-xl outline-none">
          {food.name}
        </h3>
        <p className="mt-1 text-xs text-muted">
          USDA FoodData Central, {food.source.dataset}: “{food.source.description}” (FDC {food.source.fdcId}). Per 100 g: {n(food.per100g.kcal)} kcal, {food.per100g.protein} g protein.
        </p>
        {food.note && <p className="mt-1 text-sm text-warn">{food.note}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <div className="space-y-1.5">
          <label htmlFor={`${id}-serving`} className="block text-sm font-medium">
            Serving
          </label>
          <select
            id={`${id}-serving`}
            name="serving"
            value={serving}
            onChange={(e) => {
              setServing(e.target.value);
              setAmount(e.target.value === 'g' ? '100' : '1');
            }}
            className={inputClass}
          >
            {food.portions.map((p, i) => (
              <option key={p.label} value={String(i)}>
                {p.label} ({p.grams} g)
              </option>
            ))}
            <option value="g">Grams</option>
          </select>
        </div>
        <Field label={serving === 'g' ? 'Grams' : 'How many'} htmlFor={`${id}-amount`} error={error}>
          <Input
            id={`${id}-amount`}
            name="amount"
            type="number"
            inputMode="decimal"
            min="0"
            step={serving === 'g' ? '1' : '0.25'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-amount-error` : undefined}
          />
        </Field>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-slot`} className="block text-sm font-medium">
          Meal
        </label>
        <select id={`${id}-slot`} name="slot" defaultValue={defaultSlot} className={inputClass}>
          {SLOTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <p className="tabular" aria-live="polite">
        {m && resolved.ok ? (
          <>
            <span className="font-semibold">{n(m.kcal)} kcal</span> · {n(m.protein)} g protein · {resolved.grams} g
          </>
        ) : (
          <span className="text-muted">{resolved.ok ? '' : resolved.error}</span>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add'}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Back to search
        </Button>
      </div>
    </form>
  );
}
