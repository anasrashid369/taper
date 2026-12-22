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
    <div className="mx-auto max-w-xl">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight">Set up your plan</h1>
      <p className="mb-8 text-muted">Three quick steps. Calories, training phases and when to add weight follow from them, and adjust as you log.</p>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-sunk" />}>
        <Gate />
      </Suspense>
    </div>
  );
}
