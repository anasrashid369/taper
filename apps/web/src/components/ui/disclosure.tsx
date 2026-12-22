'use client';
import { useState, type ReactNode } from 'react';

/**
 * A native <details> whose starting state comes from the server but then belongs to the user,
 * so a refresh after logging something does not snap it shut under them.
 */
export function Disclosure({ summary, defaultOpen = false, className = '', children }: { summary: ReactNode; defaultOpen?: boolean; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className={`group ${className}`}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {summary}
        <svg viewBox="0 0 16 16" className="size-4 text-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path d="m4 6 4 4 4-4" />
        </svg>
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}
