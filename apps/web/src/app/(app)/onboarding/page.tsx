import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { requireContext } from '@/server/session';
import { OnboardingForm } from './onboarding-form';

export const metadata: Metadata = { title: 'Set up your plan' };

async function Gate() {
  const { profile } = await requireContext({ onboarding: true });
  if (profile.onboarded) redirect('/today');
  return <OnboardingForm />;
}

export default function OnboardingPage() {
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Set up your plan</h1>
      <p className="mt-3 mb-10 max-w-xl text-muted">Three quick steps. Calories, training phases and when to add weight follow from them, and adjust as you log.</p>
      <Suspense fallback={<OnboardingSkeleton />}>
        <Gate />
      </Suspense>
    </div>
  );
}

function OnboardingSkeleton() {
  return (
    <div className="grid gap-10 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14" aria-busy="true" aria-label="Loading">
      <div className="space-y-6">
        <div className="h-1 rounded-full bg-sunk" />
        <div className="h-8 w-72 rounded-lg bg-sunk" />
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 rounded-xl bg-sunk" />
          ))}
        </div>
      </div>
      <div className="hidden h-44 rounded-card bg-sunk lg:block" />
    </div>
  );
}
