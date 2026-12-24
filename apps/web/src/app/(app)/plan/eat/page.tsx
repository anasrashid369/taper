import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BULK_DAY, BULK_SHAKE, describeItem, EAT_MORE_TIPS, FAT_PER_MEAL_CAP_G, LOW_FAT_TIPS, nextMeal, recipeMacros, SMALL_CHANGE_KCAL, thousands } from '@taper/core';
import { buttonClass } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { timeIn } from '@/server/clock';
import { requireContext } from '@/server/session';
import { ShakeButton } from './shake-button';

export const metadata: Metadata = { title: 'Eating plan' };

const DAY = BULK_DAY.map((m) => ({ ...m, macros: recipeMacros(m.items) }));
const DAY_KCAL = DAY.reduce((a, m) => a + m.macros.kcal, 0);
const SHAKE = recipeMacros(BULK_SHAKE.items);

/** "Add one roti and a banana" style advice for the gap between the sample day and the user's target. */
function matchTarget(target: number): string {
  const gap = target - DAY_KCAL;
  const n = Math.round(Math.abs(gap) / SMALL_CHANGE_KCAL);
  if (n === 0) return 'This day matches your target as it is.';
  const times = n === 1 ? 'one roti and a banana' : `${n} rotis and ${n} bananas`;
  return gap > 0 ? `Your target is ${thousands(gap)} kcal higher: add ${times} across the day.` : `Your target is ${thousands(-gap)} kcal lower: leave out ${times}.`;
}

export default function EatPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-sunk" />}>
      <Eat />
    </Suspense>
  );
}

async function Eat() {
  const { profile } = await requireContext();
  const next = nextMeal(timeIn(profile.timezone));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader eyebrow="Your daily target" title={`${thousands(profile.kcal)} kcal · ${profile.protein} g protein`} />
        <p className="text-muted">
          Six meals about three hours apart, so you never have to eat a huge plate. {matchTarget(profile.kcal)}
          {profile.lowFatMeals && ` Low-fat meals are on: keep each meal to about ${FAT_PER_MEAL_CAP_G} g of fat.`}
        </p>
        <a href="/plan/eat/reminders.ics" download className={buttonClass('secondary', 'md', 'mt-5')}>
          Add meal reminders to your calendar
        </a>
        <p className="mt-2 text-xs text-muted">Six daily alarms at the meal times below. Works with Google, Apple and Outlook calendars.</p>
      </Card>

      <Card>
        <CardHeader eyebrow="The easiest 560 kcal of the day" title="The shake" />
        <p className="text-muted">
          Blend {BULK_SHAKE.items.map(describeItem).join(', ')}. About {Math.round(SHAKE.kcal)} kcal, {Math.round(SHAKE.protein)} g protein and only{' '}
          {Math.round(SHAKE.fat)} g fat, and it barely fills you.
        </p>
        <ul className="mt-2 text-sm text-muted">
          {BULK_SHAKE.extras.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <div className="mt-5">
          <ShakeButton />
        </div>
      </Card>

      <section aria-labelledby="day-h" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="day-h" className="font-display text-xl font-semibold tracking-tight">
            A day of eating
          </h2>
          <p className="text-sm text-muted tabular">About {thousands(DAY_KCAL)} kcal</p>
        </div>
        <ol className="space-y-3">
          {DAY.map((m) => {
            const isNext = m.slot === next.slot;
            return (
              <li key={m.slot} aria-current={isNext ? 'time' : undefined} className={`rounded-2xl border p-4 sm:p-5 ${isNext ? 'border-primary bg-accent-soft/50' : 'border-rule bg-surface'}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm text-muted tabular">
                    {m.time}
                    {isNext && <span className="ml-2 font-medium text-accent-ink">Next</span>}
                  </p>
                  <p className="text-sm tabular">
                    {Math.round(m.macros.kcal)} kcal · {Math.round(m.macros.protein)} g protein · {Math.round(m.macros.fat)} g fat
                  </p>
                </div>
                <h3 className="mt-1 font-medium">{m.title}</h3>
                <p className="mt-0.5 text-sm text-muted">{m.items.map(describeItem).join(', ')}</p>
              </li>
            );
          })}
        </ol>
        <p className="text-sm text-muted">Swap chicken for fish, egg whites or low-fat paneer. Weigh rice and chicken for the first two weeks.</p>
      </section>

      <Card>
        <Disclosure summary="How to eat more without feeling stuffed">
          <dl className="space-y-3 text-sm">
            {EAT_MORE_TIPS.map((t) => (
              <div key={t.title}>
                <dt className="font-medium">{t.title}</dt>
                <dd className="text-muted">{t.body}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
        <Disclosure summary="Lighter meals, easier on the stomach" defaultOpen={profile.lowFatMeals} className="border-t border-rule">
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted marker:text-rule-strong">
            {LOW_FAT_TIPS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">
            Turn on <Link href="/settings" className="font-medium text-accent-ink underline underline-offset-4">Keep meals low in fat</Link> in settings to
            set your fat target to match.
          </p>
        </Disclosure>
      </Card>
    </div>
  );
}
