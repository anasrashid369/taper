'use client';
import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type ReactNode } from 'react';
import { bmi, FAT_PER_MEAL_CAP_G, GOAL_INFO, GOALS, isGoal, suggestsLeanBulk, targetsFor, type Goal, type Sex } from '@taper/core';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { GradedPhoto } from '@/components/ui/graded-photo';
import { GOAL_PHOTOS } from '@/content/photos';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { completeOnboarding } from './actions';

const noop = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
/** The calendar date in a zone, as YYYY-MM-DD. */
const dayIn = (timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const STEPS = [
  { title: 'What are you training for?', fields: ['goal'] },
  { title: 'About you', fields: ['sex', 'age', 'heightCm', 'weightKg'] },
  { title: 'Your starting plan', fields: ['startDate', 'goalWeightKg'] },
] as const;

type Body = { sex: Sex | ''; age: string; heightCm: string; weightKg: string };

/** Three short steps instead of one long form. Every input stays mounted, so the final submit posts all of them. */
export function OnboardingForm() {
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(completeOnboarding(fd)), null);
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | ''>('');
  const [body, setBody] = useState<Body>({ sex: '', age: '', heightCm: '', weightKg: '' });
  const [lowFat, setLowFat] = useState(false);
  const tz = useSyncExternalStore(noop, browserTimeZone, () => 'UTC');
  const form = useRef<HTMLFormElement>(null);
  const stepEl = (i: number) => form.current?.querySelector<HTMLFieldSetElement>(`[data-step="${i}"]`);
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k]?.[0] : undefined);

  // A server error on an earlier step: go back to it.
  const errored = state && !state.ok ? STEPS.findIndex((s) => s.fields.some((f) => state.fieldErrors?.[f])) : -1;
  const [shownError, setShownError] = useState<ActionResult | null>(null);
  if (errored >= 0 && state !== shownError) {
    setShownError(state);
    setStep(errored);
  }

  // Move focus to the new step's heading, but not on first load.
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) stepEl(step)?.querySelector<HTMLElement>('h2')?.focus();
    moved.current = true;
  }, [step]);

  function next() {
    const inputs = stepEl(step)?.querySelectorAll<HTMLInputElement>('input') ?? [];
    for (const input of inputs) if (!input.reportValidity()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  const preview =
    goal && body.sex && Number(body.age) >= 14 && Number(body.heightCm) >= 120 && Number(body.weightKg) >= 30
      ? targetsFor(
          goal,
          { sex: body.sex, age: Number(body.age), heightCm: Number(body.heightCm), weightKg: Number(body.weightKg) },
          { lowFatMeals: lowFat },
        )
      : null;
  const suggestTrack = preview && goal ? suggestsLeanBulk(goal, Number(body.weightKg), Number(body.heightCm)) : false;
  const setField = (k: keyof Body) => (e: ChangeEvent<HTMLInputElement>) => setBody((b) => ({ ...b, [k]: e.target.value }));

  return (
    <form ref={form} action={action} className="grid gap-10 pb-36 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14 lg:pb-0">
      <div className="min-w-0 space-y-8">
        <input type="hidden" name="timezone" value={tz} />
        <Progress step={step} />

        <Step index={0} current={step}>
          <div role="radiogroup" aria-label="Goal" className="grid gap-3 sm:grid-cols-2">
            {GOALS.map((g) => (
              <Choice
                key={g}
                name="goal"
                value={g}
                checked={goal === g}
                onChange={(v) => isGoal(v) && setGoal(v)}
                required
                title={GOAL_INFO[g].label}
                goal={g}
              >
                {GOAL_INFO[g].blurb}
              </Choice>
            ))}
          </div>
          {err('goal') && (
            <p role="alert" className="text-sm text-bad">
              {err('goal')}
            </p>
          )}
        </Step>

        <Step index={1} current={step} hint="Used only to estimate how much you burn. You can change your targets later.">
          <div>
            <p className="mb-1.5 text-sm font-medium" id="sex-label">
              Sex
            </p>
            <div role="radiogroup" aria-labelledby="sex-label" className="grid grid-cols-2 gap-3">
              {(['female', 'male'] as const).map((s) => (
                <Choice
                  key={s}
                  name="sex"
                  value={s}
                  checked={body.sex === s}
                  onChange={(v) => setBody((b) => ({ ...b, sex: v as Sex }))}
                  required
                  title={s === 'male' ? 'Male' : 'Female'}
                  compact
                />
              ))}
            </div>
            {err('sex') && (
              <p role="alert" className="mt-1.5 text-sm text-bad">
                {err('sex')}
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Age" htmlFor="age" error={err('age')}>
              <Input
                id="age"
                name="age"
                type="number"
                inputMode="numeric"
                min={14}
                max={90}
                placeholder="28"
                required
                value={body.age}
                onChange={setField('age')}
                aria-invalid={!!err('age')}
              />
            </Field>
            <Field label="Height (cm)" htmlFor="heightCm" error={err('heightCm')}>
              <Input
                id="heightCm"
                name="heightCm"
                type="number"
                inputMode="numeric"
                min={120}
                max={230}
                placeholder="175"
                required
                value={body.heightCm}
                onChange={setField('heightCm')}
                aria-invalid={!!err('heightCm')}
              />
            </Field>
            <Field label="Weight (kg)" htmlFor="weightKg" error={err('weightKg')}>
              <Input
                id="weightKg"
                name="weightKg"
                type="number"
                inputMode="decimal"
                step="0.1"
                min={30}
                max={250}
                placeholder="72"
                required
                value={body.weightKg}
                onChange={setField('weightKg')}
                aria-invalid={!!err('weightKg')}
              />
            </Field>
          </div>
        </Step>

        <Step index={2} current={step}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First gym day" htmlFor="startDate" error={err('startDate')} hint="The plan counts weeks from here.">
              {/* Keyed by zone: the server renders in UTC, then the browser's own date replaces it. */}
              <Input
                key={tz}
                id="startDate"
                name="startDate"
                type="date"
                required
                defaultValue={dayIn(tz)}
                aria-invalid={!!err('startDate')}
              />
            </Field>
            <Field
              label="Goal weight (optional)"
              htmlFor="goalWeightKg"
              error={err('goalWeightKg')}
              hint="In kg. Leave it empty if you have none."
            >
              <Input id="goalWeightKg" name="goalWeightKg" type="number" inputMode="decimal" step="0.1" min={30} max={250} />
            </Field>
          </div>
          {suggestTrack && (
            <div className="rounded-2xl border border-rule bg-surface p-5">
              <p className="font-medium">
                Your BMI is {bmi(Number(body.weightKg), Number(body.heightCm)).toFixed(1)}: the Skinny to muscular track was built for this.
              </p>
              <p className="mt-1 text-sm text-muted">{GOAL_INFO['lean-bulk'].blurb}</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => setGoal('lean-bulk')}>
                Use this track instead
              </Button>
            </div>
          )}
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="lowFatMeals"
              checked={lowFat}
              onChange={(e) => setLowFat(e.target.checked)}
              className="mt-1 size-4 accent-(--teal)"
            />
            <span>
              <span className="font-medium">Keep meals low in fat</span>
              <span className="mt-0.5 block text-sm text-muted">
                If fatty food upsets your stomach. About {FAT_PER_MEAL_CAP_G} g of fat a meal at most.
              </span>
            </span>
          </label>
        </Step>

        {state && !state.ok && !state.fieldErrors && (
          <p role="alert" className="text-sm text-bad">
            {state.error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-rule pt-6">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} className={step === 0 ? 'invisible' : ''}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            // Distinct keys: reusing one DOM button would turn this click into a submit once the step changes.
            <Button key="next" size="lg" onClick={next}>
              Next
            </Button>
          ) : (
            <Button key="submit" type="submit" size="lg" disabled={pending}>
              {pending ? 'Building your plan…' : 'Build my plan'}
            </Button>
          )}
        </div>
      </div>

      <TargetPreview preview={preview} goal={goal} />
    </form>
  );
}

/**
 * The targets the answers so far produce, updated as they change. One element: docked at the bottom
 * of the screen on phones, pinned beside the form on wide screens.
 */
function TargetPreview({ preview, goal }: { preview: ReturnType<typeof targetsFor> | null; goal: Goal | '' }) {
  return (
    <aside
      aria-labelledby="preview-h"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-surface/95 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:sticky lg:top-20 lg:bottom-auto lg:z-auto lg:self-start lg:rounded-card lg:border lg:bg-surface lg:p-6 lg:backdrop-blur-none"
    >
      <div aria-live="polite" aria-atomic="true">
        <h2 id="preview-h" className="text-xs font-medium text-muted lg:text-sm">
          Your daily targets
        </h2>
        {preview && goal ? (
          <>
            <p className="display text-2xl tabular lg:mt-1 lg:text-4xl">{preview.kcal.toLocaleString('en-US')} kcal</p>
            <p className="text-sm tabular lg:mt-1">
              {preview.protein} g protein · {preview.carbs} g carbs · {preview.fat} g fat
            </p>
            <p className="mt-1 text-xs text-muted lg:mt-4 lg:text-sm">
              For {GOAL_INFO[goal].label.toLowerCase()}. {targetNote(goal)} The plan adjusts this from your weigh-ins.
            </p>
          </>
        ) : (
          <p className="mt-0.5 text-sm text-muted lg:mt-2">
            {goal ? 'Fill in About you to see them.' : 'Pick a goal, then fill in About you to see them.'}
          </p>
        )}
      </div>
    </aside>
  );
}

function targetNote(goal: Goal): string {
  const offset = GOAL_INFO[goal].kcalOffset;
  if (offset > 0) return `That is about ${offset} kcal over what you burn.`;
  if (offset < 0) return `That is about ${-offset} kcal under what you burn.`;
  return 'That is about what you burn.';
}

function Progress({ step }: { step: number }) {
  return (
    <div>
      <p className="text-sm text-muted">
        Step {step + 1} of {STEPS.length}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden>
        {STEPS.map((s, i) => (
          <span key={s.title} className={`h-1 rounded-full ${i <= step ? 'bg-signature' : 'bg-raised'}`} />
        ))}
      </div>
    </div>
  );
}

function Step({ index, current, hint, children }: { index: number; current: number; hint?: string; children: ReactNode }) {
  return (
    <fieldset data-step={index} hidden={index !== current} className="space-y-5">
      <h2 tabIndex={-1} className="display text-2xl outline-none sm:text-3xl">
        {STEPS[index]!.title}
      </h2>
      {hint && <p className="-mt-3 text-sm text-muted">{hint}</p>}
      {children}
    </fieldset>
  );
}

function Choice({
  name,
  value,
  checked,
  onChange,
  title,
  required,
  compact,
  goal,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (v: string) => void;
  title: string;
  required?: boolean;
  compact?: boolean;
  goal?: Goal;
  children?: ReactNode;
}) {
  return (
    <label
      className={`group flex cursor-pointer overflow-hidden rounded-xl border bg-surface ${goal ? 'sm:flex-col' : 'flex-col'} transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal ${checked ? 'border-teal ring-1 ring-teal' : 'border-rule-strong/60 hover:border-rule-strong'}`}
    >
      {goal && (
        <span className="relative block w-24 shrink-0 bg-raised sm:aspect-[16/7] sm:w-auto">
          {/* The label says what the goal is; the photo only sets the mood, so screen readers skip it. */}
          <GradedPhoto photo={GOAL_PHOTOS[goal]} sizes="(min-width: 1024px) 19rem, (min-width: 640px) 45vw, 6rem" alt="" />
        </span>
      )}
      <span className={`flex gap-3 ${compact ? 'items-center p-3' : 'items-start p-4'}`}>
        <input
          type="radio"
          name={name}
          value={value}
          checked={checked}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          className="mt-1 size-4 shrink-0 accent-(--teal)"
        />
        <span>
          <span className="block font-semibold">{title}</span>
          {children && <span className="mt-0.5 block text-sm text-muted">{children}</span>}
        </span>
      </span>
    </label>
  );
}
