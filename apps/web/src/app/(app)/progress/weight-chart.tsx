'use client';
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { diffDays } from '@taper/core';
import { dayLabel, pointsIn, rangesFor, signed, summary, type RangeKey, type WeightPoint } from './progress-model';

const W = 720;
const H = 240;
const PAD = 14;

/**
 * Weigh-ins and their 7-day average. Drag or hover across the chart, or focus it and use the arrow
 * keys, to read any day; it is a slider over the days, so screen readers announce each one.
 */
export function WeightChart({ points: all }: { points: WeightPoint[] }) {
  const ranges = rangesFor(all);
  const [range, setRange] = useState<RangeKey>(ranges.some((r) => r.key === '8w') ? '8w' : ranges[0]!.key);
  const points = pointsIn(all, range);
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked === null ? points.length - 1 : Math.min(picked, points.length - 1);
  const dragging = useRef(false);
  const plot = useRef<HTMLDivElement>(null);
  const gradId = useId();
  const sum = summary(points);

  const first = points[0]!;
  const span = Math.max(diffDays(points.at(-1)!.date, first.date), 1);
  const values = points.flatMap((p) => [p.kg, p.avg]);
  let lo = Math.min(...values) - 0.3;
  let hi = Math.max(...values) + 0.3;
  if (hi - lo < 1.5) {
    const mid = (hi + lo) / 2;
    lo = mid - 0.75;
    hi = mid + 0.75;
  }
  const xf = (p: WeightPoint) => diffDays(p.date, first.date) / span; // 0..1
  const yf = (kg: number) => (PAD + (1 - (kg - lo) / (hi - lo)) * (H - PAD * 2)) / H; // 0..1
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${(xf(p) * W).toFixed(1)} ${(yf(p.avg) * H).toFixed(1)}`).join(' ');
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const dots = points.map((p) => `M${(xf(p) * W).toFixed(1)} ${(yf(p.kg) * H).toFixed(1)}h0`).join(' ');
  const ticks = [hi - (hi - lo) * 0.15, (hi + lo) / 2, lo + (hi - lo) * 0.15].map((v) => Math.round(v * 10) / 10);

  const sel = points[index]!;
  const valueText = `${dayLabel(sel.date, true)}: weighed ${sel.kg.toFixed(1)} kg, 7-day average ${sel.avg.toFixed(1)} kg`;

  function pickAt(clientX: number) {
    const box = plot.current?.getBoundingClientRect();
    if (!box) return;
    const f = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(xf(points[i]!) - f) < Math.abs(xf(points[best]!) - f)) best = i;
    setPicked(best);
  }
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointerdown') {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (e.pointerType === 'mouse' || dragging.current) pickAt(e.clientX);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key];
    let next: number | null = null;
    if (step !== undefined) next = Math.min(points.length - 1, Math.max(0, index + step));
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = points.length - 1;
    if (next === null) return;
    e.preventDefault();
    setPicked(next);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <dl className="grid grid-cols-3 gap-x-6 gap-y-1 sm:gap-x-10">
          <Figure label="7-day average" value={sum ? sum.now.toFixed(1) : sel.avg.toFixed(1)} unit="kg" />
          <Figure label="Change" value={sum ? signed(sum.change) : '–'} unit="kg" />
          <Figure label="Per week" value={sum ? signed(sum.perWeek, 2) : '–'} unit="kg" />
        </dl>
        {ranges.length > 1 && (
          <div role="group" aria-label="Time range" className="flex gap-1 rounded-xl border border-rule bg-sunk p-1">
            {ranges.map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={range === r.key}
                aria-label={r.name}
                onClick={() => {
                  setRange(r.key);
                  setPicked(null);
                }}
                className="min-w-11 rounded-lg px-3 py-1.5 text-sm font-semibold text-muted tabular hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink"
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="mt-6 min-h-6 text-sm tabular" aria-hidden>
        <span className="text-muted">{dayLabel(sel.date, true)} · </span>
        <span className="font-semibold">{sel.kg.toFixed(1)} kg</span>
        <span className="text-muted"> weighed · </span>
        <span className="font-semibold text-teal">{sel.avg.toFixed(1)} kg</span>
        <span className="text-muted"> average</span>
      </p>

      <div className="relative mt-2 pl-10">
        {ticks.map((t) => (
          <span key={t} className="absolute left-0 -translate-y-1/2 text-[11px] text-muted tabular" style={{ top: `${yf(t) * 100}%` }} aria-hidden>
            {t.toFixed(1)}
          </span>
        ))}
        <div
          ref={plot}
          role="slider"
          tabIndex={0}
          aria-label="Weigh-in day"
          aria-valuemin={0}
          aria-valuemax={points.length - 1}
          aria-valuenow={index}
          aria-valuetext={valueText}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={onKey}
          className="relative h-56 cursor-crosshair touch-pan-y rounded-lg outline-offset-4 select-none focus-visible:outline-2 focus-visible:outline-teal sm:h-64"
        >
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={`${gradId}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--teal)" stopOpacity="0.32" />
                <stop offset="1" stopColor="var(--blue)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${gradId}-line`} x1="0" y1="0" x2={W} y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="var(--teal)" />
                <stop offset="1" stopColor="var(--blue)" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <line key={t} x1={0} x2={W} y1={yf(t) * H} y2={yf(t) * H} className="stroke-rule" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            <path d={area} fill={`url(#${gradId}-fill)`} />
            <path d={dots} className="stroke-muted/70" strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" />
            <path d={line} stroke={`url(#${gradId}-line)`} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" />
            <line x1={xf(sel) * W} x2={xf(sel) * W} y1={0} y2={H} className="stroke-ink/50" strokeWidth={1} strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* Draws the line in from the left on load and on each range change. Reduced motion skips it. */}
          <div key={range} aria-hidden className="pointer-events-none absolute -inset-1 origin-right animate-wipe bg-paper" />
          <span className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full border-2 border-paper bg-muted" style={{ left: `${xf(sel) * 100}%`, top: `${yf(sel.kg) * 100}%` }} aria-hidden />
          <span className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-[3px] border-paper bg-teal shadow-[0_0_0_4px_rgb(85_209_196/0.25)]" style={{ left: `${xf(sel) * 100}%`, top: `${yf(sel.avg) * 100}%` }} aria-hidden />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted tabular" aria-hidden>
          <span>{dayLabel(first.date)}</span>
          <span>{dayLabel(points.at(-1)!.date)}</span>
        </div>
      </div>

      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-muted/70" aria-hidden /> Daily weigh-in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full bg-signature" aria-hidden /> 7-day average, the number the plan uses
        </span>
        <span className="hidden sm:inline">Drag across the chart, or focus it and use the arrow keys.</span>
      </p>
    </div>
  );
}

function Figure({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 display text-2xl tabular sm:text-[1.75rem]">
        {value}
        <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">{unit}</span>
      </dd>
    </div>
  );
}
