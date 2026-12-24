'use client';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function OnboardingError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-card border border-rule bg-surface p-6">
      <h1 className="display text-2xl">Setup could not load.</h1>
      <p className="mt-2 text-muted">Your account is fine. This is usually a dropped connection; try again in a moment.</p>
      <Button className="mt-5" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
