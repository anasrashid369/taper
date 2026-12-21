'use client';
import { useState } from 'react';
import type { Advice } from '@taper/core';
import { AdviceCard } from './advice-card';

/** Shows the most urgent advice first and folds the rest, so today's session stays within reach on a phone. */
export function AdviceList({ advice, visible = 3 }: { advice: readonly Advice[]; visible?: number }) {
  const [open, setOpen] = useState(false);
  const shown = open ? advice : advice.slice(0, visible);
  const hidden = advice.length - shown.length;
  return (
    <div className="space-y-3">
      {shown.map((a) => (
        <AdviceCard key={a.id} advice={a} />
      ))}
      {advice.length > visible && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full rounded-xl border border-dashed border-rule-strong py-3 text-sm text-muted hover:bg-sunk hover:text-ink">
          {open ? 'Show less' : `Show ${hidden} more`}
        </button>
      )}
    </div>
  );
}
