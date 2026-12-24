import type { Metadata } from 'next';
import { Suspense } from 'react';
import { addDays, averageWeight, BULK_PHASES, currentProgram, GOAL_INFO, monthsBetween, phaseOneMarkerStatus, PROGRAMS } from '@taper/core';
import { Card, CardHeader, Meter, Stat } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { requireContext } from '@/server/session';
import { SwitchToTrack } from './switch-to-track';

export const metadata: Metadata = { title: 'Your plan' };

/** How the review adjusts the track, in the order a lifter meets the rules. */
const ADJUSTMENTS = [
  'Every three weeks it compares your weekly weight averages. Gaining under 0.15 kg a week in the first six months while eating your target: add 150-200 kcal.',
  'After month 2, gaining over 0.3 kg a week is probably fat: remove about 150 kcal. Fast gain in the first two months is mostly water, so it waits.',
  'Every 5 kg you gain, a heavier body burns more: add 150-200 kcal once.',
  'Once a month the tape decides: a waist growing faster than chest and arms means cut 200 kcal.',
  'You move to the next phase when your main lifts stall for three weeks although you eat and sleep well, not when the calendar says so.',
  'No gain at all after eight weeks on target food: see a doctor for basic blood tests before adding even more.',
];

export default function PlanPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-sunk" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const { user, profile, services, today } = await requireContext();
  const [weights, sessions] = await Promise.all([services.repos.body.weights(user.id, addDays(today, -13)), services.repos.workouts.sessions(user.id)]);
  const program = currentProgram(PROGRAMS, profile.startDate, today, profile.programOverride);
  const months = profile.startDate && today >= profile.startDate ? monthsBetween(profile.startDate, today) : 0;
  const now = averageWeight(weights, today);
  const start = profile.startWeightKg;
  const goal = profile.goalWeightKg;
  const markers = phaseOneMarkerStatus(sessions);
  const onTrack = profile.goal === 'lean-bulk';

  return (
    <div className="space-y-6">
      {!onTrack && (
        <Card className="border-accent/40 bg-accent-soft/40">
          <CardHeader eyebrow={`Your goal is ${GOAL_INFO[profile.goal].label}`} title="This plan is the Skinny to muscular track" />
          <p className="text-sm text-muted">
            Everyone can read it. Switch to the track and the plan review uses its rules: calorie checks every three weeks, a step up every 5 kg and a
            monthly tape check.
          </p>
          <SwitchToTrack />
        </Card>
      )}

      <Card>
        <CardHeader eyebrow={`Phase ${program.id} of 3 · month ${Math.floor(months) + 1}`} title={program.name} />
        <p className="text-muted">{program.blurb}</p>
        {start && now && (
          <div className="mt-6 space-y-3 border-t border-rule pt-5">
            <div className="grid grid-cols-3 gap-4">
              <Stat label="Started" value={start.toFixed(1)} unit="kg" />
              <Stat label="Now, 7-day avg" value={now.toFixed(1)} unit="kg" />
              <Stat label="Goal" value={goal ? goal.toFixed(0) : '–'} unit={goal ? 'kg' : undefined} />
            </div>
            {goal && goal > start && <Meter value={Math.max(0, now - start)} max={goal - start} label="Weight gained towards your goal" />}
          </div>
        )}
      </Card>

      <section aria-labelledby="phases-h" className="space-y-3">
        <h2 id="phases-h" className="font-display text-xl font-semibold tracking-tight">
          Three phases
        </h2>
        <ol className="space-y-3">
          {BULK_PHASES.map((p) => {
            const current = p.id === program.id;
            return (
              <li key={p.id} aria-current={current ? 'step' : undefined} className={`rounded-2xl border p-5 ${current ? 'border-primary bg-accent-soft/50' : 'border-rule bg-surface'}`}>
                <p className="text-sm text-muted">
                  {p.months} · {p.weight}
                  {current && <span className="ml-2 font-medium text-accent-ink">You are here</span>}
                </p>
                <h3 className="mt-1 font-medium">
                  {p.id}. {p.name}
                </h3>
                <p className="mt-1 text-sm text-muted">
                  {p.training}. {p.goal}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {program.id === 1 && (
        <Card>
          <CardHeader eyebrow="Guides, not deadlines" title="Phase 1 strength markers" />
          <ul className="space-y-2">
            {markers.map((m) => (
              <li key={m.label} className="flex items-center gap-3">
                <span aria-hidden className={`grid size-5 place-items-center rounded-full text-xs ${m.met ? 'bg-good text-white' : 'border border-rule-strong'}`}>
                  {m.met ? '✓' : ''}
                </span>
                <span className={m.met ? '' : 'text-muted'}>{m.label}</span>
                <span className="sr-only">{m.met ? 'reached' : 'not yet'}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">The plan review tells you when to move on: when your lifts stall although you eat and sleep well.</p>
        </Card>
      )}

      <Card>
        <Disclosure summary="How the plan adjusts itself">
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted marker:text-rule-strong">
            {ADJUSTMENTS.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Disclosure>
      </Card>
    </div>
  );
}
