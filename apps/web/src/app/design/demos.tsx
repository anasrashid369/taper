'use client';
import { useState } from 'react';
import { CountUp } from '@/components/motion/count-up';
import { SpotlightButton } from '@/components/motion/spotlight';
import { Button } from '@/components/ui/button';

export function SpotlightDemo() {
  return (
    <SpotlightButton className="rounded-[var(--radius-card)] border border-rule bg-surface p-6 text-left hover:border-rule-strong/60">
      <span className="block text-sm text-muted">Clickable card</span>
      <span className="mt-1 block font-display text-lg font-bold">3 lifts are ready for more weight</span>
      <span className="mt-2 block text-sm text-muted">Hover with a mouse: a soft light follows the pointer and the card lifts 2px.</span>
    </SpotlightButton>
  );
}

export function CountDemo() {
  const [kcal, setKcal] = useState(2800);
  return (
    <div className="flex flex-wrap items-center gap-6 rounded-[var(--radius-card)] border border-rule bg-surface p-6">
      <p className="display text-5xl">
        <CountUp value={kcal} />
        <span className="ml-2 font-sans text-base font-normal tracking-normal text-muted">kcal</span>
      </p>
      <Button onClick={() => setKcal((k) => k + 150)}>Raise target by 150 kcal</Button>
      <Button variant="ghost" onClick={() => setKcal(2800)}>
        Reset
      </Button>
    </div>
  );
}
