import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Card, CardHeader } from '@/components/ui/card';
import { requireContext } from '@/server/session';
import { TargetsForm } from './targets-form';

export const metadata: Metadata = { title: 'Settings' };

async function Settings() {
  const { user, profile, services } = await requireContext();
  const history = await services.repos.coach.history(user.id, 20);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <CardHeader eyebrow="Nutrition" title="Daily targets" />
        <TargetsForm values={{ kcal: profile.kcal, protein: profile.protein, fat: profile.fat, carbs: profile.carbs, kcalStep: profile.kcalStep }} />
      </Card>
      <Card>
        <CardHeader eyebrow="History" title="Plan changes" />
        {history.length ? (
          <ol className="space-y-3 text-sm">
            {history.map((h, i) => (
              <li key={i} className="border-l-2 border-rule pl-3">
                <p className="font-mono text-xs text-muted">{h.date}</p>
                <p>{h.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">Every change the plan makes for you will be listed here, with the date.</p>
        )}
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl">Settings</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-sunk" />}>
        <Settings />
      </Suspense>
    </div>
  );
}
