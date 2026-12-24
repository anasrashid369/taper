import type { ComponentProps, ReactNode } from 'react';

/** A plain surface. Only use one where content needs grouping; spacing and rules do the rest. */
export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return (
    <section className={`rounded-[var(--radius-card)] border border-rule bg-surface p-5 shadow-card sm:p-6 ${className}`} {...props} />
  );
}

export function CardHeader({ title, eyebrow, action }: { title: ReactNode; eyebrow?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div>
        {eyebrow && <p className="mb-1 text-sm text-muted">{eyebrow}</p>}
        <h2 className="font-display text-xl leading-tight font-bold tracking-tight">{title}</h2>
      </div>
      {action}
    </header>
  );
}

export function Stat({ label, value, unit, hint }: { label: string; value: ReactNode; unit?: string; hint?: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 display text-[1.75rem] tabular">
        {value}
        {unit && <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/**
 * Progress towards a target as a bar. The signature gradient fills up to the target;
 * past it, the bar rescales so the target sits at a tick and the overshoot shows beyond it.
 *
 * The overshoot is neutral unless `attention` is set. Set it only from the coaching rules
 * (an advice item that flags this number), never from a threshold invented in the UI.
 */
export function Meter({
  value,
  max,
  label,
  attention = false,
  className = '',
}: {
  value: number;
  max: number;
  label: string;
  attention?: boolean;
  className?: string;
}) {
  const over = max > 0 && value > max;
  const scale = over ? value : max;
  const fill = scale > 0 ? Math.max(0, Math.min(value, max)) / scale : 0;
  const extra = over ? (value - max) / scale : 0;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={over ? `${Math.round(value)} of ${max}, ${Math.round(value - max)} over` : `${Math.round(value)} of ${max}`}
      className={`relative h-2 rounded-full bg-raised ${className}`}
    >
      <div className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-signature" style={{ transform: `scaleX(${fill})` }} />
      {over && (
        <>
          <div
            className={`absolute inset-y-0 right-0 w-full origin-right rounded-r-full ${attention ? 'bg-warn' : 'bg-muted'}`}
            style={{ transform: `scaleX(${extra})` }}
          />
          <div
            className="absolute -inset-y-1 w-0.5 rounded-full bg-ink"
            style={{ left: `calc(${(max / scale) * 100}% - 1px)` }}
            aria-hidden
          />
        </>
      )}
    </div>
  );
}
