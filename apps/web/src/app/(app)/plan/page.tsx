import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { addDays, averageWeight, BULK_PHASES, currentProgram, GOAL_INFO, monthsBetween, phaseOneMarkerStatus, PROGRAMS } from '@taper/core';
import { Meter, Stat } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { requireContext } from '@/server/session';
import { PhaseTimeline } from './phase-timeline';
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
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const { user, profile, services, today } = await requireContext();
  const [weights, sessions] = await Promise.all([services.repos.body.weights(user.id, addDays(today, -13)), services.repos.workouts.sessions(user.id)]);
  const program = currentProgram(PROGRAMS, profile.startDate, today, profile.programOverride);
  const started = !!profile.startDate && today >= profile.startDate;
  const months = started ? monthsBetween(profile.startDate!, today) : 0;
  const now = averageWeight(weights, today);
  const start = profile.startWeightKg;
  const goal = profile.goalWeightKg;
  const markers = phaseOneMarkerStatus(sessions);
  const onTrack = profile.goal === 'lean-bulk';
  const phase = BULK_PHASES.find((p) => p.id === program.id)!;

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-14">
      <div className="min-w-0 space-y-12">
        {!onTrack && (
          <section aria-labelledby="track-h" className="rounded-card border border-teal/40 bg-surface p-5 sm:p-6">
            <p className="text-sm text-muted">Your goal is {GOAL_INFO[profile.goal].label}</p>
            <h2 id="track-h" className="mt-1 text-lg font-semibold">
              This plan is the Skinny to muscular track
            </h2>
            <p className="mt-2 text-sm text-muted">
              Everyone can read it. Switch to the track and the plan review uses its rules: calorie checks every three weeks, a step up every 5 kg and a
              monthly tape check.
            </p>
            <SwitchToTrack />
          </section>
        )}

        <section aria-labelledby="phase-h">
          <p className="text-sm text-muted tabular">
            Phase {program.id} of 3 · {started ? `month ${Math.floor(months) + 1}` : 'starts on your first gym day'}
          </p>
          <h2 id="phase-h" className="mt-1 display text-3xl sm:text-4xl">
            {program.name}
          </h2>
          <p className="mt-3 max-w-xl text-muted">{program.blurb}</p>
        </section>

        <section aria-labelledby="phases-h">
          <h2 id="phases-h" className="mb-4 text-lg font-semibold">
            Three phases
          </h2>
          <PhaseTimeline current={program.id} months={months} />
          <p className="mt-5 max-w-xl text-xs text-muted">
            The marker follows the calendar, which is only a guide. You move on when your main lifts stall for three weeks although you eat and sleep well.
          </p>
        </section>

        <section aria-labelledby="weight-h" className="border-t border-rule pt-10">
          <h2 id="weight-h" className="mb-5 text-lg font-semibold">
            Weight
          </h2>
          {start && now ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <Stat label="Started" value={start.toFixed(1)} unit="kg" />
                <Stat label="Now, 7-day avg" value={now.toFixed(1)} unit="kg" />
                <Stat label="Goal" value={goal ? goal.toFixed(0) : '–'} unit={goal ? 'kg' : undefined} hint={goal ? undefined : 'Set one in Settings'} />
              </div>
              {goal && goal > start && <Meter value={Math.max(0, now - start)} max={goal - start} label="Weight gained towards your goal" />}
            </div>
          ) : (
            <p className="text-sm text-muted">Weigh in on Today for a few mornings and your starting point and current average show here.</p>
          )}
        </section>

        <Disclosure summary="How the plan adjusts itself" className="border-t border-rule pt-2">
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted marker:text-rule-strong">
            {ADJUSTMENTS.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Disclosure>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        {program.id === 1 ? (
          <section aria-labelledby="markers-h" className="rounded-card border border-rule bg-surface p-5 sm:p-6">
            <p className="text-sm text-muted">Guides, not deadlines</p>
            <h2 id="markers-h" className="mt-1 text-lg font-semibold">
              Phase 1 strength markers
            </h2>
            <ul className="mt-4 space-y-3">
              {markers.map((m) => (
                <li key={m.label} className="flex items-center gap-3">
                  <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full ${m.met ? 'bg-signature text-on-primary' : 'border-2 border-rule-strong'}`}>
                    {m.met && (
                      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.5}>
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    )}
                  </span>
                  <span className={m.met ? 'font-medium' : 'text-muted'}>{m.label}</span>
                  <span className="sr-only">{m.met ? 'reached' : 'not yet'}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t border-rule pt-4 text-sm text-muted">
              {markers.filter((m) => m.met).length} of {markers.length} reached. They tick off from the workouts you finish.{' '}
              <Link href="/train" className="font-medium text-teal underline underline-offset-4">
                Log a workout
              </Link>
            </p>
          </section>
        ) : (
          <section aria-labelledby="next-h" className="rounded-card border border-rule bg-surface p-5 sm:p-6">
            <h2 id="next-h" className="text-lg font-semibold">
              In this phase
            </h2>
            <p className="mt-2 text-sm text-muted">
              {phase.training}. {phase.weight}.
            </p>
          </section>
        )}
      </aside>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="grid gap-12 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-14" aria-busy="true" aria-label="Loading your plan">
      <div className="space-y-12">
        <div className="space-y-3">
          <div className="h-4 w-40 rounded bg-sunk" />
          <div className="h-9 w-52 rounded-lg bg-sunk" />
          <div className="h-4 w-full max-w-xl rounded bg-sunk" />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-10">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3">
              <div className="h-2.5 rounded-full bg-sunk" />
              <div className="h-4 w-24 rounded bg-sunk" />
            </div>
          ))}
        </div>
        <div className="h-24 rounded-lg bg-sunk" />
      </div>
      <div className="h-60 rounded-card bg-sunk" />
    </div>
  );
}
