import { BULK_PHASES } from '@taper/core';

/** The month range in a phase's label, "Months 6-18" → [6, 18]. */
function monthsOf(label: string): [number, number] {
  const m = /(\d+)\s*-\s*(\d+)/.exec(label);
  return m ? [Number(m[1]), Number(m[2])] : [0, 1];
}

/** How far through the current phase the calendar is, from 0 to 1. */
export function phaseProgress(phase: number, months: number): number {
  const p = BULK_PHASES.find((x) => x.id === phase);
  if (!p) return 0;
  const [lo, hi] = monthsOf(p.months);
  return Math.min(1, Math.max(0, (months - lo) / (hi - lo)));
}

/**
 * The three phases side by side, with a "you are here" marker as far through the current one as
 * the calendar is. The calendar is only a guide (the lifts decide), and the caption says so.
 */
export function PhaseTimeline({ current, months }: { current: number; months: number }) {
  const f = phaseProgress(current, months);
  const at = ((current - 1 + f) / BULK_PHASES.length) * 100;
  const [, hi] = monthsOf(BULK_PHASES.find((x) => x.id === current)?.months ?? '');
  const month = Math.floor(months) + 1;

  return (
    <div>
      <div className="relative h-9" aria-hidden>
        {/* The V marker points exactly at where you are; its label slides only as far as the edges allow. */}
        <span className="absolute top-0 -translate-x-1/2 rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-ink" style={{ left: `clamp(3.25rem, ${at}%, calc(100% - 3.25rem))` }}>
          You are here
        </span>
        <svg viewBox="0 0 12 7" className="absolute bottom-0 w-3 -translate-x-1/2 text-teal" style={{ left: `${at}%` }} fill="currentColor">
          <path d="M0 0h12L6 7z" />
        </svg>
      </div>
      <ol className="mt-1.5 grid grid-cols-3 gap-1.5 sm:gap-2">
        {BULK_PHASES.map((p) => {
          const state = p.id < current ? 'done' : p.id === current ? 'now' : 'next';
          return (
            <li key={p.id} aria-current={state === 'now' ? 'step' : undefined}>
              <div className="relative h-2.5 overflow-hidden rounded-full bg-raised">
                {state === 'done' && <div className="absolute inset-0 bg-teal/60" />}
                {state === 'now' && <div className="absolute inset-y-0 left-0 rounded-full bg-signature" style={{ width: `${Math.max(f * 100, 4)}%` }} />}
              </div>
              <p className={`mt-3 text-sm font-semibold ${state === 'next' ? 'text-muted' : ''}`}>
                <span className="text-muted tabular">{p.id}</span> {p.name}
              </p>
              <p className="mt-0.5 text-xs text-muted tabular">{p.months}</p>
              <p className="mt-0.5 hidden text-xs text-muted sm:block">{p.weight}</p>
              {state === 'now' && (
                <p className="sr-only">
                  You are here: month {month} of about {hi}.
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
