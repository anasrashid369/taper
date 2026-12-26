import type { Metadata } from 'next';
import { Suspense } from 'react';
import { sumMacros } from '@taper/core';
import { Meter } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { timeIn } from '@/server/clock';
import { env } from '@/server/env';
import { requireContext } from '@/server/session';
import { CustomFood } from './custom-food';
import { FoodLogger } from './food-logger';
import { RemoveButton } from './remove-button';
import { SLOTS, slotAt, slotName } from './slots';

export const metadata: Metadata = { title: 'Food' };

const n = (v: number) => Math.round(v).toLocaleString('en-US');
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export default function FoodPage() {
  return (
    <Suspense fallback={<FoodSkeleton />}>
      <Food />
    </Suspense>
  );
}

/** How an entry's amount reads: "2 × 1 piece", "150 g", "1 serving". */
function amountText(amount: number, unit: string) {
  if (unit === 'g') return `${amount} g`;
  if (unit === 'serving' && amount === 1) return 'your serving';
  return amount === 1 ? unit : `${amount} × ${unit}`;
}

async function Food() {
  const { user, profile, services, today } = await requireContext();
  const entries = await services.repos.food.entries(user.id, today);
  const eaten = sumMacros(entries);
  const defaultSlot = slotAt(timeIn(profile.timezone));
  const order = new Map<string, number>(SLOTS.map((s, i) => [s.id, i]));
  const groups = [...new Set(entries.map((e) => e.slot))].sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));

  return (
    <div className="grid gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12">
      <div className="min-w-0 space-y-8">
        <header>
          <p className="text-sm text-muted">{longDate(today)}</p>
          <h1 className="mt-1 display text-3xl">Food</h1>
          <p className="mt-3 max-w-prose text-sm text-muted">
            Search for what you ate, pick the serving, add it. Values come from USDA FoodData Central; home-cooked dishes vary, mostly with the oil and ghee
            used, so treat curries and rice dishes as estimates.
          </p>
        </header>

        <FoodLogger defaultSlot={defaultSlot} mealCamera={env.mealCamera} />

        <Disclosure summary="Not in the list? Add your own food" className="rounded-card border border-rule px-4 sm:px-5">
          <div className="pb-5">
            <CustomFood defaultSlot={defaultSlot} />
          </div>
        </Disclosure>

        <section aria-labelledby="eaten-h">
          <h2 id="eaten-h" className="display text-xl">
            Eaten today
          </h2>
          {entries.length === 0 ? (
            <p className="mt-3 text-muted">Nothing logged yet today.</p>
          ) : (
            <div className="mt-3 space-y-5">
              {groups.map((slot) => {
                const rows = entries.filter((e) => e.slot === slot);
                const total = sumMacros(rows);
                return (
                  <section key={slot} aria-labelledby={`slot-${slot}`}>
                    <div className="flex items-baseline justify-between gap-3 border-b border-rule pb-1.5">
                      <h3 id={`slot-${slot}`} className="text-sm font-medium">
                        {slotName(slot)}
                      </h3>
                      <span className="text-sm text-muted tabular">{n(total.kcal)} kcal</span>
                    </div>
                    <ul className="divide-y divide-rule">
                      {rows.map((e) => (
                        <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="font-medium">
                              {e.name}
                              {e.source === 'custom' && <span className="ml-2 text-xs font-normal text-muted">your values</span>}
                            </p>
                            <p className="text-sm text-muted tabular">
                              {amountText(e.amount, e.unit)} · {n(e.kcal)} kcal · {n(e.protein)} g protein
                            </p>
                          </div>
                          <RemoveButton id={e.id} name={e.name} />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <aside aria-labelledby="totals-h" className="lg:sticky lg:top-20 lg:self-start">
        <section className="rounded-card border border-rule bg-surface p-5">
          <h2 id="totals-h" className="sr-only">
            Today&apos;s totals
          </h2>
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <p className="font-medium tabular">
              {n(eaten.kcal)} of {n(profile.kcal)} kcal
            </p>
            <span className="text-sm text-muted tabular">{profile.kcal - eaten.kcal > 0 ? `${n(profile.kcal - eaten.kcal)} to go` : 'Target reached'}</span>
          </div>
          <Meter value={eaten.kcal} max={profile.kcal} label="Calories eaten against target" />
          <p className="mt-4 mb-2.5 font-medium tabular">
            {n(eaten.protein)} of {profile.protein} g protein
          </p>
          <Meter value={eaten.protein} max={profile.protein} label="Protein eaten against target" />
        </section>
      </aside>
    </div>
  );
}

function FoodSkeleton() {
  return (
    <div className="space-y-6 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading food log">
      <div className="space-y-2">
        <div className="h-4 w-40 rounded bg-sunk" />
        <div className="h-9 w-1/3 rounded-lg bg-sunk" />
      </div>
      <div className="h-40 rounded-card bg-sunk" />
      <div className="h-56 rounded-card bg-sunk" />
    </div>
  );
}
