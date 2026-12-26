'use client';
import type { TableFood } from '@taper/core';
import { matchDishes, type DishMatch } from '@taper/core/dish-match';
import { FOOD_TABLE } from '@taper/core/food-table';
import { useEffect, useId, useRef, useState } from 'react';
import { Button, buttonClass } from '@/components/ui/button';
import { loadImageModel, photoToCanvas, type ImageModel } from '@/lib/siglip';

/*
 * Experimental meal camera: guesses the dish from a photo, on this device, then the user picks the
 * exact food and serving. Calories only ever come from the sourced table. Loaded only when the user
 * opens it (a lazy chunk), and only when MEAL_CAMERA=on.
 */

const byId = new Map(FOOD_TABLE.map((f) => [f.id, f]));

type State =
  | { step: 'idle' }
  | { step: 'working'; what: string }
  | { step: 'guesses'; matches: DishMatch[] }
  | { step: 'foods'; match: DishMatch }
  | { step: 'error'; message: string };

export default function MealCamera({ onPick, onClose }: { onPick: (food: TableFood) => void; onClose: () => void }) {
  const [state, setState] = useState<State>({ step: 'idle' });
  const model = useRef<Promise<ImageModel> | null>(null);
  const alive = useRef(true);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    alive.current = true;
    heading.current?.focus();
    return () => {
      alive.current = false;
      void model.current?.then((m) => m.close(), () => {});
    };
  }, []);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setState({ step: 'working', what: 'Reading the photo…' });
    let canvas: HTMLCanvasElement;
    try {
      canvas = await photoToCanvas(file);
    } catch {
      if (alive.current) setState({ step: 'error', message: 'That photo could not be read. Try a JPEG or PNG.' });
      return;
    }
    try {
      if (!model.current) {
        if (alive.current) setState({ step: 'working', what: 'Loading the image model (about 80 MB the first time; it stays cached after that)…' });
        model.current = loadImageModel();
      }
      const m = await model.current;
      if (!alive.current) return;
      setState({ step: 'working', what: 'Looking at the photo…' });
      const v = await m.embed(canvas);
      if (alive.current) setState({ step: 'guesses', matches: matchDishes(v, 3) });
    } catch (e) {
      model.current = null;
      if (!alive.current) return;
      const setup = e instanceof Error && e.message === 'notsetup';
      setState({ step: 'error', message: setup ? 'The meal camera is not set up on this server.' : 'The image model could not run in this browser. Search instead.' });
    }
  }

  return (
    <div className="mt-3 space-y-4">
      <div>
        <h3 ref={heading} tabIndex={-1} className="display text-xl outline-none">
          Guess from a photo
        </h3>
        <p className="mt-1 text-xs text-muted">
          Experimental. The photo is looked at on this device and is never uploaded or stored. It only suggests a dish: you pick the exact food and serving,
          and calories come from the USDA table.
        </p>
      </div>

      {(state.step === 'idle' || state.step === 'error') && (
        <div className="space-y-2">
          <label htmlFor={`${id}-photo`} className={buttonClass('primary', 'lg', 'cursor-pointer')}>
            Choose a photo
          </label>
          <input id={`${id}-photo`} type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          {state.step === 'error' && (
            <p role="alert" className="text-sm font-medium text-warn">
              {state.message}
            </p>
          )}
        </div>
      )}

      {state.step === 'working' && (
        <p role="status" aria-live="polite" className="text-sm">
          {state.what}
        </p>
      )}

      {state.step === 'guesses' && (
        <div>
          <p className="text-sm font-medium">Is it one of these?</p>
          <ul className="mt-2 divide-y divide-rule rounded-[10px] border border-rule">
            {state.matches.map((m) => (
              <li key={m.dish.id}>
                <button type="button" onClick={() => setState({ step: 'foods', match: m })} className="w-full px-3 py-2.5 text-left font-medium hover:bg-raised/60">
                  {m.dish.name}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">A guess, most likely first. If none is right, search instead.</p>
        </div>
      )}

      {state.step === 'foods' && (
        <div>
          <p className="text-sm font-medium">Which {state.match.dish.name.toLowerCase()}?</p>
          <ul className="mt-2 divide-y divide-rule rounded-[10px] border border-rule">
            {state.match.dish.foods
              .map((fid) => byId.get(fid))
              .filter((f): f is TableFood => !!f)
              .map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => onPick(f)} className="flex w-full items-baseline justify-between gap-3 px-3 py-2.5 text-left hover:bg-raised/60">
                    <span className="font-medium">{f.name}</span>
                    <span className="shrink-0 text-sm text-muted tabular">{Math.round(f.per100g.kcal)} kcal / 100 g</span>
                  </button>
                </li>
              ))}
          </ul>
          <button type="button" onClick={() => setState({ step: 'idle' })} className="mt-2 text-sm underline">
            Try another photo
          </button>
        </div>
      )}

      <Button type="button" variant="ghost" onClick={onClose}>
        Search instead
      </Button>
    </div>
  );
}
