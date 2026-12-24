import { diffDays } from '@taper/core';
import type { BarEvidence, Evidence, WeightEvidence } from './today-model';

/** The numbers behind a suggestion, drawn small. The figure has a text summary, so nothing depends on seeing it. */
export function EvidenceChart({ evidence, size = 'md' }: { evidence: Evidence; size?: 'md' | 'lg' }) {
  return (
    <figure className="mt-4">
      {evidence.kind === 'weight' ? <WeightSpark e={evidence} size={size} /> : <Bars e={evidence} size={size} />}
      <figcaption className="mt-2 text-xs text-muted">{evidence.summary}</figcaption>
    </figure>
  );
}

const W = 320;

function WeightSpark({ e, size }: { e: WeightEvidence; size: 'md' | 'lg' }) {
  const H = size === 'lg' ? 112 : 84;
  const pad = 8;
  const span = Math.max(diffDays(e.end, e.start), 1);
  const values = [...e.days.map((d) => d.kg), ...e.average.map((d) => d.kg), ...(e.band ? [e.band.lowKg, e.band.highKg, e.band.startKg] : [])];
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi - lo < 1) {
    const mid = (hi + lo) / 2;
    lo = mid - 0.5;
    hi = mid + 0.5;
  }
  const x = (date: string) => (diffDays(date, e.start) / span) * W;
  const y = (kg: number) => pad + (1 - (kg - lo) / (hi - lo)) * (H - pad * 2);
  const line = e.average.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.kg).toFixed(1)}`).join(' ');
  const dots = e.days.map((p) => `M${x(p.date).toFixed(1)} ${y(p.kg).toFixed(1)}h0`).join(' ');

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block w-full" style={{ height: H }} aria-hidden>
        {e.band && (
          <polygon
            points={`${x(e.band.from)},${y(e.band.startKg)} ${x(e.band.to)},${y(e.band.highKg)} ${x(e.band.to)},${y(e.band.lowKg)}`}
            className="fill-teal/15 stroke-teal/40"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path d={dots} className="stroke-muted/60" strokeWidth={4} strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" />
        <path d={line} className="stroke-ink" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" />
      </svg>
      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-muted/60" /> Daily weigh-ins
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full bg-ink" /> 7-day average
        </span>
        {e.band && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm bg-teal/30" /> Plan&apos;s range
          </span>
        )}
      </p>
    </div>
  );
}

const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function Bars({ e, size }: { e: BarEvidence; size: 'md' | 'lg' }) {
  const H = size === 'lg' ? 96 : 72;
  const top = Math.max(e.target, ...e.bars.map((b) => b.value ?? 0)) * 1.1;
  return (
    <div aria-hidden>
      <div className="relative" style={{ height: H }}>
        <div className="absolute inset-x-0 border-t border-dashed border-teal/70" style={{ bottom: `${(e.target / top) * 100}%` }}>
          <span className="absolute -top-4.5 right-0 text-[11px] text-teal tabular">{e.targetLabel}</span>
        </div>
        <div className="flex h-full items-end gap-1.5">
          {e.bars.map((b) => (
            <div key={b.date} className="flex h-full flex-1 items-end">
              {b.value === null ? (
                <div className="h-0.5 w-full rounded-full bg-rule" />
              ) : (
                <div className="w-full rounded-t-[3px] bg-rule-strong" style={{ height: `${(b.value / top) * 100}%` }} />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex gap-1.5 text-center text-[11px] text-muted">
        {e.bars.map((b) => (
          <span key={b.date} className="flex-1">
            {DAY[new Date(`${b.date}T12:00:00Z`).getUTCDay()]}
          </span>
        ))}
      </div>
    </div>
  );
}
