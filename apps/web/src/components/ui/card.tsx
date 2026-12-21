import type { ComponentProps, ReactNode } from 'react';

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`rounded-xl border border-rule bg-surface p-5 ${className}`} {...props} />;
}

export function CardHeader({ title, eyebrow, action }: { title: ReactNode; eyebrow?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div>
        {eyebrow && <p className="mb-1 font-mono text-[11px] tracking-wider text-muted uppercase">{eyebrow}</p>}
        <h2 className="font-serif text-2xl leading-tight">{title}</h2>
      </div>
      {action}
    </header>
  );
}

export function Stat({ label, value, unit, hint }: { label: string; value: ReactNode; unit?: string; hint?: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[11px] tracking-wider text-muted uppercase">{label}</p>
      <p className="mt-1 font-mono text-2xl tabular">
        {value}
        {unit && <span className="ml-1 text-sm text-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** A thin progress bar; turns amber past 100%. */
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} className="h-1.5 overflow-hidden rounded-full bg-sunk">
      <div className={`h-full rounded-full ${value > max * 1.05 ? 'bg-warn' : 'bg-accent'}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
