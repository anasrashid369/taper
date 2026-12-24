import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BULK_DAY, BULK_SHAKE, describeItem, EAT_MORE_TIPS, FAT_PER_MEAL_CAP_G, LOW_FAT_TIPS, nextMeal, recipeMacros, SMALL_CHANGE_KCAL, thousands } from '@taper/core';
import { buttonClass } from '@/components/ui/button';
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
    <Suspense fallback={<EatSkeleton />}>
      <Eat />
    </Suspense>
  );
}

async function Eat() {
  const { profile } = await requireContext();
  const next = nextMeal(timeIn(profile.timezone));

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-14">
      <div className="min-w-0 space-y-10">
        <section aria-labelledby="day-h">
          <div className="mb-6 flex items-baseline justify-between gap-3">
            <h2 id="day-h" className="display text-2xl">
              A day of eating
            </h2>
            <p className="text-sm text-muted tabular">About {thousands(DAY_KCAL)} kcal</p>
          </div>
          {/* A vertical timeline: the rail runs through the time dots, and the next meal is lit. */}
          <ol className="relative space-y-2 before:absolute before:top-3 before:bottom-3 before:left-[5px] before:w-0.5 before:rounded-full before:bg-rule">
            {DAY.map((m) => {
              const isNext = m.slot === next.slot;
              return (
                <li key={m.slot} aria-current={isNext ? 'time' : undefined} className="relative pl-8">
                  <span
                    aria-hidden
                    className={`absolute top-5 left-0 size-3 rounded-full ${isNext ? 'bg-signature shadow-[0_0_0_4px_rgb(85_209_196/0.22)]' : 'border-2 border-rule-strong bg-paper'}`}
                  />
                  <div className={`rounded-card px-4 py-3.5 sm:px-5 ${isNext ? 'border border-teal/50 bg-surface' : ''}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-sm tabular">
                        <span className={isNext ? 'font-semibold text-teal' : 'text-muted'}>{m.time}</span>
                        {isNext && <span className="ml-2 rounded-full bg-raised px-2 py-0.5 text-xs font-semibold">Next</span>}
                      </p>
                      <p className="text-xs text-muted tabular">
                        {Math.round(m.macros.kcal)} kcal · {Math.round(m.macros.protein)} g protein · {Math.round(m.macros.fat)} g fat
                      </p>
                    </div>
                    <h3 className="mt-1 font-semibold">{m.title}</h3>
                    <p className="mt-0.5 text-sm text-muted">{m.items.map(describeItem).join(', ')}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 pl-8 text-sm text-muted">Swap chicken for fish, egg whites or low-fat paneer. Weigh rice and chicken for the first two weeks.</p>
        </section>

        <div className="divide-y divide-rule border-y border-rule">
          <Disclosure summary="How to eat more without feeling stuffed" className="py-2">
            <dl className="space-y-3 pb-3 text-sm">
              {EAT_MORE_TIPS.map((t) => (
                <div key={t.title}>
                  <dt className="font-medium">{t.title}</dt>
                  <dd className="text-muted">{t.body}</dd>
                </div>
              ))}
            </dl>
          </Disclosure>
          <Disclosure summary="Lighter meals, easier on the stomach" defaultOpen={profile.lowFatMeals} className="py-2">
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted marker:text-rule-strong">
              {LOW_FAT_TIPS.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="mt-3 pb-3 text-sm text-muted">
              Turn on{' '}
              <Link href="/settings#meals" className="font-medium text-teal underline underline-offset-4">
                Keep meals low in fat
              </Link>{' '}
              in settings to set your fat target to match.
            </p>
          </Disclosure>
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <section aria-labelledby="target-h" className="rounded-card border border-rule bg-surface p-5 sm:p-6">
          <h2 id="target-h" className="text-sm text-muted">
            Your daily target
          </h2>
          <p className="mt-1 display text-3xl tabular">
            {thousands(profile.kcal)}
            <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">kcal</span>
          </p>
          <p className="mt-0.5 text-sm tabular">{profile.protein} g protein</p>
          <p className="mt-4 text-sm text-muted">
            Six meals about three hours apart, so you never face a huge plate. {matchTarget(profile.kcal)}
            {profile.lowFatMeals && ` Low-fat meals are on: keep each meal to about ${FAT_PER_MEAL_CAP_G} g of fat.`}
          </p>
          <a href="/plan/eat/reminders.ics" download className={buttonClass('secondary', 'md', 'mt-5 w-full')}>
            Add meal reminders to your calendar
          </a>
          <p className="mt-2 text-xs text-muted">Six daily alarms at the meal times. Works with Google, Apple and Outlook calendars.</p>
        </section>

        <section aria-labelledby="shake-h" className="rounded-card border border-rule p-5 sm:p-6">
          <p className="text-sm text-muted">The easiest 560 kcal of the day</p>
          <h2 id="shake-h" className="mt-1 text-lg font-semibold">
            The shake
          </h2>
          <p className="mt-2 text-sm text-muted">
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
        </section>
      </aside>
    </div>
  );
}

function EatSkeleton() {
  return (
    <div className="grid gap-12 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-14" aria-busy="true" aria-label="Loading the eating plan">
      <div className="space-y-3">
        <div className="mb-6 h-7 w-48 rounded-lg bg-sunk" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="ml-8 h-20 rounded-card bg-sunk" />
        ))}
      </div>
      <div className="space-y-6">
        <div className="h-64 rounded-card bg-sunk" />
        <div className="h-56 rounded-card bg-sunk" />
      </div>
    </div>
  );
}
