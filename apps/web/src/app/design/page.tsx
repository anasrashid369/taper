import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Meter } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { Wordmark } from '@/components/ui/logo';
import { CountDemo, SpotlightDemo } from './demos';

export const metadata: Metadata = { title: 'Design tokens', robots: { index: false } };

/*
 * The design system on one page, for review. Off in production unless TAPER_SPECIMEN=1,
 * so it never ships as part of the product.
 */
const SWATCHES = [
  { name: 'Ink', token: 'paper', hex: '#08111C', note: 'Page ground' },
  { name: 'Slate', token: 'surface', hex: '#121C2A', note: 'Surfaces' },
  { name: 'Raised', token: 'raised', hex: '#1A2636', note: 'Hover, chips, tracks' },
  { name: 'Text', token: 'ink', hex: '#E8EEF5', note: '14.7:1 on slate' },
  { name: 'Muted', token: 'muted', hex: '#8FA1B8', note: '6.5:1 on slate' },
  { name: 'Teal', token: 'teal', hex: '#55D1C4', note: '9.2:1 on slate' },
  { name: 'Ocean', token: 'blue', hex: '#3A7BFF', note: 'Fills only. Text uses #5B8DFF (5.5:1)' },
  { name: 'Amber', token: 'warn', hex: '#FFB457', note: 'Needs attention only. 9.7:1' },
] as const;

const PROGRESS = [
  { case: '0%', value: 0 },
  { case: '50%', value: 1400 },
  { case: '100%', value: 2800 },
  { case: 'Over target', value: 3350 },
  { case: 'Over, flagged by a rule', value: 3350, attention: true },
];
const TARGET = 2800;

export default function DesignPage() {
  return (
    <Suspense>
      <Specimen />
    </Suspense>
  );
}

async function Specimen() {
  await connection();
  if (process.env.NODE_ENV === 'production' && process.env.TAPER_SPECIMEN !== '1') notFound();

  return (
    <main id="main" className="mx-auto max-w-6xl space-y-20 px-5 py-12 sm:px-8">
      <header className="flex items-end justify-between gap-6 border-b border-rule pb-8">
        <div>
          <Wordmark />
          <h1 className="mt-6 display text-4xl sm:text-6xl">Design tokens</h1>
          <p className="mt-3 max-w-xl text-muted">
            Athletic, precise and calm. One signature gradient, used with purpose; amber only when something needs you.
          </p>
        </div>
      </header>

      <section aria-labelledby="colour" className="space-y-6">
        <h2 id="colour" className="display text-2xl">
          Colour
        </h2>
        <div className="h-24 rounded-[var(--radius-card)] bg-signature" aria-label="Signature gradient, teal to ocean blue" role="img" />
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-rule bg-rule sm:grid-cols-4">
          {SWATCHES.map((s) => (
            <li key={s.token} className="bg-surface p-4">
              <div className="h-12 rounded-md ring-1 ring-white/10 ring-inset" style={{ background: `var(--${s.token})` }} />
              <p className="mt-3 text-sm font-semibold">{s.name}</p>
              <p className="text-xs text-muted tabular">{s.hex}</p>
              <p className="mt-1 text-xs text-muted">{s.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="type" className="space-y-6">
        <h2 id="type" className="display text-2xl">
          Type
        </h2>
        <div className="space-y-6 border-l-2 border-teal/60 pl-6">
          <p className="display text-5xl sm:text-7xl">A coach that adjusts as you do.</p>
          <p className="display text-3xl">Not gaining: add 150 kcal</p>
          <p className="font-display text-xl font-bold tracking-tight">Section heading, Archivo bold</p>
          <p className="max-w-xl text-[17px] leading-relaxed">
            Instrument Sans for reading. Your 7-day average went from 60.2 to 60.1 kg over 3 weeks. At this stage the plan expects 0.15–0.25
            kg a week.
          </p>
          <p className="text-sm text-muted">Small and muted, for supporting detail.</p>
          <div className="flex flex-wrap items-baseline gap-10">
            <p className="display text-6xl tabular">
              2,800<span className="ml-2 font-sans text-base font-normal tracking-normal text-muted">kcal</span>
            </p>
            <p className="display text-6xl tabular">
              60.1<span className="ml-2 font-sans text-base font-normal tracking-normal text-muted">kg</span>
            </p>
            <p className="display text-6xl tabular text-signature">+0.18</p>
          </div>
          <p className="text-sm text-muted">Tabular numerals: 111.1 and 888.8 take the same width.</p>
        </div>
      </section>

      <section aria-labelledby="actions" className="space-y-6">
        <h2 id="actions" className="display text-2xl">
          Buttons and inputs
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Try the demo</Button>
          <Button>Raise target by 150 kcal</Button>
          <Button variant="secondary">Log a shake</Button>
          <Button variant="ghost">Not now</Button>
          <Button variant="danger" size="sm">
            Delete account
          </Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" className="outline-2 outline-offset-2 outline-teal">
            Focused (keyboard)
          </Button>
        </div>
        <div className="grid max-w-3xl gap-5 sm:grid-cols-3">
          <Field label="Morning weight" htmlFor="d-w" hint="In kg.">
            <Input id="d-w" defaultValue="60.1" />
          </Field>
          <Field label="Empty" htmlFor="d-e">
            <Input id="d-e" placeholder="72" />
          </Field>
          <Field label="With an error" htmlFor="d-x" error="That looks too low. Enter kg, not lb.">
            <Input id="d-x" defaultValue="12" aria-invalid />
          </Field>
        </div>
      </section>

      <section aria-labelledby="progress" className="space-y-6">
        <div>
          <h2 id="progress" className="display text-2xl">
            Progress
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            A bar, with the numbers beside it. Past the target the bar rescales and the target becomes a tick. The overshoot is neutral; it
            turns amber only when a coaching rule flags it. (A V-shaped meter was tried and dropped: half-filled arms were hard to read at a
            glance, and 100% looked like over target.)
          </p>
        </div>
        <ul className="divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-rule bg-surface">
          {PROGRESS.map((p) => (
            <li key={p.case} className="grid items-center gap-2 px-5 py-5 sm:grid-cols-[8rem_1fr]">
              <span className="text-sm text-muted">{p.case}</span>
              <div>
                <Numbers value={p.value} attention={p.attention} />
                <Meter value={p.value} max={TARGET} label={`Calories, ${p.case}`} attention={p.attention} className="mt-2.5" />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="surfaces" className="space-y-6">
        <h2 id="surfaces" className="display text-2xl">
          Surfaces and motion
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-[var(--radius-card)] border border-rule bg-surface p-6">
            <p className="text-sm text-muted">Static surface</p>
            <p className="mt-1 font-display text-lg font-bold">Not clickable: no lift, no light</p>
            <p className="mt-2 text-sm text-muted">Grouping only. Most content sits on the ground with hairline rules instead.</p>
          </div>
          <SpotlightDemo />
        </div>
        <CountDemo />
      </section>

      <section aria-labelledby="edge">
        <div className="edge-taper rounded-b-[var(--radius-card)] bg-surface px-6 pb-16">
          <h2 id="edge" className="display text-2xl">
            The taper edge
          </h2>
          <p className="mt-2 max-w-xl text-muted">
            Section changes rise at a slight angle, the line of a trained back. Used between landing sections only.
          </p>
        </div>
      </section>
    </main>
  );
}

function Numbers({ value, attention = false }: { value: number; attention?: boolean }) {
  const over = value - TARGET;
  return (
    <p className="text-sm tabular">
      <span className="font-display text-lg font-bold">{value.toLocaleString('en-US')}</span>
      <span className="text-muted"> / {TARGET.toLocaleString('en-US')} kcal</span>
      {over > 0 ? (
        <span className={`ml-2 ${attention ? 'text-warn' : 'text-muted'}`}>{over.toLocaleString('en-US')} over</span>
      ) : (
        <span className="ml-2 text-muted">{(TARGET - value).toLocaleString('en-US')} to go</span>
      )}
    </p>
  );
}
