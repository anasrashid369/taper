'use client';
import { useId, useState, type CSSProperties } from 'react';
import type { Goal } from '@taper/core';
import { CountUp } from '@/components/motion/count-up';
import { EXAMPLE_DAYS, exampleWeights } from './example';
import type { PreviewGoal, PreviewPoint } from './preview-data';

/** A true minus for losses, a plus for gains, and no sign on zero. */
const signed = (n: number) => (Math.abs(n) < 0.005 ? '0.00' : `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(2)}`);
const kg = (n: number) => n.toFixed(1);
const kcal = (n: number) => n.toLocaleString('en-US');

/** Teal when the rules say change nothing, amber when they ask for a change. */
const SEVERITY = {
  act: { label: 'Do this', color: 'var(--warn)', dot: 'bg-warn' },
  watch: { label: 'Worth a look', color: 'var(--warn)', dot: 'bg-warn' },
  good: { label: 'On track', color: 'var(--teal)', dot: 'bg-teal' },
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
  const change = point.deltaKcal === 0 ? 'no change' : `${point.deltaKcal > 0 ? '+' : '−'}${Math.abs(point.deltaKcal)} kcal`;

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="animate-rise rounded-[20px] border border-rule bg-surface p-5 shadow-card [animation-delay:80ms] sm:p-7"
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

      <WeightChart startKg={g.startKg} point={point} color={s.color} />

      {/* The two numbers sit right above the slider, so a thumb dragging it never hides the new target. */}
      <div className="mt-6 grid grid-cols-2 items-end gap-4">
        <div>
          <label htmlFor={`${id}-rate`} className="text-sm text-muted">
            Weekly weight change
          </label>
          <output htmlFor={`${id}-rate`} className="mt-1 block display text-3xl tabular">
            {signed(rate)}
            <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">kg</span>
          </output>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted">Daily target</p>
          <p className="mt-1 tabular">
            <CountUp value={after} className="display text-3xl" />
            <span className="ml-1 text-sm text-muted">kcal</span>
          </p>
        </div>
      </div>
      <p className="mt-1 flex justify-between gap-4 text-xs text-muted tabular">
        <span>{point.severity === 'good' ? 'On plan' : 'Off plan'}</span>
        <span>
          {point.deltaKcal === 0 ? (
            'No change'
          ) : (
            <>
              <span className="font-semibold text-warn">{change}</span> from {kcal(g.kcal)}
            </>
          )}
        </span>
      </p>

      <RateSlider
        id={`${id}-rate`}
        goal={g}
        value={rate}
        color={s.color}
        valueText={`${signed(rate)} kg a week. Daily target ${kcal(after)} kcal, ${change}.`}
        onChange={(v) => setRates((r) => ({ ...r, [goal]: v }))}
      />

      <div aria-live="polite" className="mt-5 min-h-[10.5rem] animate-rise border-t border-rule pt-5 [animation-delay:520ms] sm:min-h-[9rem]">
        <p className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden className={`size-2 rounded-full ${s.dot}`} />
          {s.label}
        </p>
        <p className="mt-1.5 font-display text-lg leading-snug font-bold tracking-tight">{point.title}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{point.body}</p>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        Example: {g.who}, starting at {g.startKg} kg, weighing in daily for {EXAMPLE_DAYS / 7} weeks. The advice and target are what
        Taper&rsquo;s rules return for these weigh-ins.
      </p>
    </section>
  );
}

/**
 * A native range input, so touch, keyboard and screen readers work as they always do, drawn over a
 * track that marks the plan's healthy range and the wider zone where the rules change nothing.
 * The track is inset by half the thumb, so a percentage on it lines up with the thumb's centre.
 */
function RateSlider({
  id,
  goal,
  value,
  color,
  valueText,
  onChange,
}: {
  id: string;
  goal: PreviewGoal;
  value: number;
  color: string;
  valueText: string;
  onChange: (v: number) => void;
}) {
  const pct = (v: number) => ((v - goal.min) / (goal.max - goal.min)) * 100;
  const span = (lo: number, hi: number): CSSProperties => ({ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` });
  const zero = goal.min < 0 && goal.max > 0 ? pct(0) : null;

  return (
    <div className="mt-4">
      <div className="relative h-12">
        <div aria-hidden className="absolute inset-x-[15px] top-1/2 h-3 -translate-y-1/2 rounded-full bg-raised">
          <span className="absolute inset-y-0 rounded-full bg-teal/25" style={span(goal.onPlan[0], goal.onPlan[1])} />
          <span className="absolute inset-y-0 rounded-full bg-teal" style={span(goal.target[0], goal.target[1])} />
          {zero !== null && <span className="absolute -inset-y-1.5 w-px bg-muted/60" style={{ left: `${zero}%` }} />}
        </div>
        <input
          id={id}
          type="range"
          min={goal.min}
          max={goal.max}
          step={0.05}
          value={value}
          onChange={(e) => onChange(Math.round(Number(e.target.value) * 100) / 100)}
          aria-valuetext={valueText}
          className="slider absolute inset-0 w-full"
          style={{ '--thumb': color } as CSSProperties}
        />
      </div>
      <div aria-hidden className="relative mx-[15px] h-4 text-xs text-muted tabular">
        <span className="absolute left-0 -translate-x-1/2">{signed(goal.min)}</span>
        {zero !== null && (
          <span className="absolute -translate-x-1/2" style={{ left: `${zero}%` }}>
            0
          </span>
        )}
        <span className="absolute right-0 translate-x-1/2">{signed(goal.max)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-4 rounded-full bg-teal" />
          Healthy range: {signed(goal.target[0])} to {signed(goal.target[1])} kg a week
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-4 rounded-full bg-teal/25" />
          On plan: the rules change nothing
        </span>
      </div>
    </div>
  );
}

/** Daily weigh-ins as dots, their 7-day average as a thick line, and the healthy range as a band widening from the start. */
function WeightChart({ startKg, point, color }: { startKg: number; point: PreviewPoint; color: string }) {
  const weights = exampleWeights(startKg, point.rate);
  const weeks = EXAMPLE_DAYS / 7;
  const [low, high] = point.band;
  const bandEnd = [startKg + low * weeks, startKg + high * weeks] as const;
  const avg = weights.map((_, d) => (d < 6 ? null : weights.slice(d - 6, d + 1).reduce((a, b) => a + b, 0) / 7));
  const all = [...weights, ...bandEnd];
  const lo = Math.min(...all) - 0.5;
  const hi = Math.max(...all) + 0.5;
  const W = 360;
  const H = 220;
  const x = (d: number) => (d / EXAMPLE_DAYS) * W;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const line = avg.flatMap((v, d) => (v === null ? [] : [`${d === 6 ? 'M' : 'L'}${x(d).toFixed(1)} ${y(v).toFixed(1)}`])).join(' ');
  const dots = weights.map((v, d) => `M${x(d).toFixed(1)} ${y(v).toFixed(1)}h0`).join('');
  const end = avg.at(-1)!;
  const top = (v: number) => `${(y(v) / H) * 100}%`;

  return (
    <figure className="mt-5">
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-52 w-full overflow-visible sm:h-64"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Example weigh-ins over ${weeks} weeks, from ${kg(startKg)} to ${kg(end)} kg. The healthy range for this goal ends between ${kg(bandEnd[0])} and ${kg(bandEnd[1])} kg.`}
        >
          <polygon points={`${x(0)},${y(startKg)} ${W},${y(bandEnd[1])} ${W},${y(bandEnd[0])}`} fill="var(--teal)" opacity={0.2} />
          {[bandEnd[0], bandEnd[1]].map((v, i) => (
            <line
              key={i}
              x1={x(0)}
              y1={y(startKg)}
              x2={W}
              y2={y(v)}
              stroke="var(--teal)"
              strokeOpacity={0.75}
              strokeWidth={1.25}
              strokeDasharray="5 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {/* Zero-length round-capped strokes: dots that stay round however the chart is stretched. */}
          <path d={dots} stroke="var(--muted)" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="transition-[stroke] duration-300"
          />
        </svg>
        {/* HTML, not SVG, so the end marker stays round and the label stays crisp in a stretched chart. */}
        <span
          aria-hidden
          className="absolute right-0 size-4 translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface transition-colors duration-300"
          style={{ top: top(end), backgroundColor: color }}
        />
        <span aria-hidden className="absolute right-1 -translate-y-full pb-1.5 text-xs font-semibold text-teal" style={{ top: top(bandEnd[1]) }}>
          Healthy range
        </span>
        {/* The one orchestrated moment: on first paint a cover slides off and the trend appears left to right. */}
        <div aria-hidden className="pointer-events-none absolute -inset-1 origin-right animate-wipe bg-surface [animation-delay:260ms]" />
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-muted tabular">
        <span>Week 1 · {kg(startKg)} kg</span>
        <span>
          Week {weeks} · <span className="font-semibold text-ink">{kg(end)} kg</span>
        </span>
      </figcaption>
    </figure>
  );
}
