import type { Metadata } from 'next';
import { Suspense } from 'react';
import { shortDate } from '@taper/core';
import { Card, CardHeader } from '@/components/ui/card';
import { requireContext } from '@/server/session';
import { GoalForm } from './goal-form';
import { MealPrefsForm } from './meal-prefs-form';
import { TargetsForm } from './targets-form';

export const metadata: Metadata = { title: 'Settings' };

async function Settings() {
  const { user, profile, services } = await requireContext();
  const history = await services.repos.coach.history(user.id, 20);
  const targets = { kcal: profile.kcal, protein: profile.protein, fat: profile.fat, carbs: profile.carbs, kcalStep: profile.kcalStep };
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Your goal" />
        <GoalForm current={profile.goal} />
      </Card>
      <Card>
        <CardHeader title="Daily targets" />
        {/* Remount when the server changes the numbers (a goal change), so the inputs show them. */}
        <TargetsForm key={Object.values(targets).join('-')} values={targets} />
      </Card>
      <Card>
        <CardHeader title="Meals" />
        <MealPrefsForm lowFatMeals={profile.lowFatMeals} />
      </Card>
      <Card>
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between font-display text-xl font-semibold tracking-tight">
            Plan changes
            <span className="text-sm font-normal text-muted group-open:hidden">Show {history.length}</span>
          </summary>
          {history.length ? (
            <ol className="mt-4 space-y-3 text-sm">
              {history.map((h, i) => (
                <li key={i} className="border-l-2 border-rule pl-3">
                  <p className="text-xs text-muted">{shortDate(h.date)}</p>
                  <p>{h.text}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-muted">Every change the plan makes for you will be listed here, with the date.</p>
          )}
        </details>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display font-semibold tracking-tight text-4xl">Settings</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-sunk" />}>
        <Settings />
      </Suspense>
    </div>
  );
}
