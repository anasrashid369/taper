'use client';
import { useId, useState } from 'react';
import type { Goal } from '@taper/core';
import { CountUp } from '@/components/motion/count-up';
import { EXAMPLE_DAYS, exampleWeights } from './example';
import type { PreviewGoal, PreviewPoint } from './preview-data';

/** Same sign style as the rules' own text: +0.00 for no change. */
const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(2)}`;
const kg = (n: number) => n.toFixed(1);

const SEVERITY = {
  act: { label: 'Do this', dot: 'bg-warn' },
  watch: { label: 'Worth a look', dot: 'bg-warn/60' },
  good: { label: 'On track', dot: 'bg-teal' },
} as const;

/**
 * The landing hero: drag a weekly weight change and see what Taper's rules say.
 * Every advice line and calorie number was produced by the real rules on the server;
 * this component only picks the row for the slider's position and draws the example weigh-ins.
 */
export function CoachPreview({ goals }: { goals: PreviewGoal[] }) {
  const [goal, setGoal] = useState<Goal>(goals[0]!.goal);
  const [rates, setRates] = useState<Record<string, number>>(() => Object.fromEntries(goals.map((g) => [g.goal, g.start])));
  const id = useId();
  const g = goals.find((x) => x.goal === goal)!;
  const rate = rates[goal]!;
  const point = g.points.find((p) => p.rate === rate) ?? g.points[0]!;
  const after = g.kcal + point.deltaKcal;
  const s = SEVERITY[point.severity];

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="animate-rise rounded-[18px] border border-rule bg-surface p-5 shadow-card [animation-delay:80ms] sm:p-7"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={`${id}-title`} className="font-display text-base font-bold tracking-tight">
          Try the coach
        </h2>
        <p className="rounded-full border border-rule-strong/50 px-2.5 py-0.5 text-xs text-muted">Example data</p>
      </div>

      <fieldset className="mt-4">
        <legend className="sr-only">Goal</legend>
        <div className="flex flex-wrap gap-1.5">
          {goals.map((x) => (
            <label key={x.goal} className="cursor-pointer">
              <input
                type="radio"
                name={`${id}-goal`}
                value={x.goal}
                checked={goal === x.goal}
                onChange={() => setGoal(x.goal)}
                className="peer sr-only"
              />
              <span className="block rounded-full border border-rule px-2.5 py-1 text-[13px] text-muted peer-checked:border-teal/70 peer-checked:bg-accent-soft peer-checked:font-semibold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal hover:text-ink">
                {x.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={`${id}-rate`} className="text-sm text-muted">
            Weekly weight change
          </label>
          <output htmlFor={`${id}-rate`} className="display text-2xl tabular">
            {signed(rate)}
            <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">kg</span>
          </output>
        </div>
        <input
          id={`${id}-rate`}
          type="range"
          min={g.min}
          max={g.max}
          step={0.05}
          value={rate}
          onChange={(e) => setRates((r) => ({ ...r, [goal]: Math.round(Number(e.target.value) * 100) / 100 }))}
          aria-valuetext={`${signed(rate)} kg a week`}
          className="range mt-3 w-full"
        />
        <div className="mt-1 flex justify-between text-xs text-muted tabular" aria-hidden>
          <span>{signed(g.min)}</span>
          <span>{signed(g.max)}</span>
        </div>
      </div>

      <WeightChart startKg={g.startKg} point={point} />

      <div
        aria-live="polite"
        className="mt-5 min-h-[10.5rem] animate-rise border-t border-rule pt-5 [animation-delay:520ms] sm:min-h-[9rem]"
      >
        <p className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden className={`size-2 rounded-full ${s.dot}`} />
          {s.label}
        </p>
        <p className="mt-1.5 font-display text-lg leading-snug font-bold tracking-tight">{point.title}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{point.body}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl bg-sunk px-4 py-3">
        <span className="text-sm text-muted">Daily target</span>
        <span className="tabular">
          {point.deltaKcal === 0 ? (
            <>
              <span className="display text-xl">{g.kcal.toLocaleString('en-US')}</span>
              <span className="ml-1 text-sm text-muted">kcal · no change</span>
            </>
          ) : (
            <>
              <span className="text-sm text-muted line-through decoration-muted/60">{g.kcal.toLocaleString('en-US')}</span>
              <span aria-hidden className="mx-2 text-muted">
                →
              </span>
              <CountUp value={after} className="display text-xl" />
              <span className="ml-1 text-sm text-muted">
                kcal ({point.deltaKcal > 0 ? '+' : '−'}
                {Math.abs(point.deltaKcal)})
              </span>
            </>
          )}
        </span>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        Example: {g.who}, starting at {g.startKg} kg, weighing in daily for {EXAMPLE_DAYS / 7} weeks. The advice and target are what
        Taper&rsquo;s rules return for these weigh-ins.
      </p>
    </section>
  );
}

/** Daily weigh-ins as dots, their 7-day average as a line, and the healthy band for the goal as a wedge from the start. */
function WeightChart({ startKg, point }: { startKg: number; point: PreviewPoint }) {
  const id = useId();
  const weights = exampleWeights(startKg, point.rate);
  const weeks = EXAMPLE_DAYS / 7;
  const [low, high] = point.band;
  const bandEnd = [startKg + low * weeks, startKg + high * weeks];
  const avg = weights.map((_, d) => (d < 6 ? null : weights.slice(d - 6, d + 1).reduce((a, b) => a + b, 0) / 7));
  const all = [...weights, ...bandEnd];
  const lo = Math.min(...all) - 0.4;
  const hi = Math.max(...all) + 0.4;
  const W = 320;
  const H = 128;
  const x = (d: number) => (d / EXAMPLE_DAYS) * W;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const line = avg.flatMap((v, d) => (v === null ? [] : [`${d === 6 ? 'M' : 'L'}${x(d).toFixed(1)} ${y(v).toFixed(1)}`])).join(' ');
  const dots = weights.map((v, d) => `M${x(d).toFixed(1)} ${y(v).toFixed(1)}h0`).join('');
  const end = avg.at(-1)!;

  return (
    <figure className="mt-6">
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-32 w-full overflow-visible"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Example weigh-ins over ${weeks} weeks, from ${kg(startKg)} to ${kg(end)} kg. The healthy range for this goal ends between ${kg(bandEnd[0]!)} and ${kg(bandEnd[1]!)} kg.`}
        >
          <defs>
            {/* userSpaceOnUse: a gradient sized to the line's own box draws nothing when the line is flat (zero height). */}
            <linearGradient id={`${id}-line`} gradientUnits="userSpaceOnUse" x1="0" x2={W} y1="0" y2="0">
              <stop offset="0" stopColor="var(--teal)" />
              <stop offset="1" stopColor="var(--blue)" />
            </linearGradient>
          </defs>
          <polygon points={`${x(0)},${y(startKg)} ${W},${y(bandEnd[1]!)} ${W},${y(bandEnd[0]!)}`} fill="var(--teal)" opacity={0.12} />
          {/* Zero-length round-capped strokes: dots that stay round however the chart is stretched. */}
          <path
            d={dots}
            stroke="var(--muted)"
            strokeOpacity={0.5}
            strokeWidth={3.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={line}
            fill="none"
            stroke={`url(#${id}-line)`}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* The one orchestrated moment: on first paint a cover slides off and the trend appears left to right. */}
        <div aria-hidden className="pointer-events-none absolute -inset-1 origin-right animate-wipe bg-surface [animation-delay:260ms]" />
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-muted tabular">
        <span>Week 1 · {kg(startKg)} kg</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-3 rounded-sm bg-teal/25" />
            Healthy range
          </span>
          <span>
            Week {weeks} · {kg(end)} kg
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
