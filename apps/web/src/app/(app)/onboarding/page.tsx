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
      <p className="font-mono text-xs tracking-wider text-muted uppercase">Step 1 of 1</p>
      <h1 className="mt-1 mb-2 font-serif text-4xl">Set up your plan</h1>
      <p className="mb-8 text-muted">Four numbers. Everything else (calories, phases, when to add weight) follows from them and adjusts as you log.</p>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-sunk" />}>
        <Gate />
      </Suspense>
    </div>
  );
}
