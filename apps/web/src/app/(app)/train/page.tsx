import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { currentProgram, plannedDay, PROGRAMS } from '@taper/core';
import { ButtonLink } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { env } from '@/server/env';
import { requireContext } from '@/server/session';
import { ExerciseCard } from './exercise-card';
import { FinishButton } from './finish-button';
import { todaysWorkout } from './workout-data';
import { setCount } from './workout-fields';
import { buildSheet, doneCount } from './workout-model';

export const metadata: Metadata = { title: 'Workout' };

/** Exercises the experimental camera counter knows: the goblet squat (phase 1) and the barbell squat. */
const CAMERA_EXERCISES = new Set(['goblet', 'squat']);

export default function WorkoutPage({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  return (
    <Suspense fallback={<WorkoutSkeleton />}>
      <Workout searchParams={searchParams} />
    </Suspense>
  );
}

const time = (d: Date, tz: string) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });

async function Workout({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { day } = await searchParams;
  const { user, profile, services, today } = await requireContext();
  const program = currentProgram(PROGRAMS, profile.startDate, today, profile.programOverride);
  const planned = plannedDay(program, today);
  const picked = typeof day === 'string' && program.days[day] ? day : null;
  const dayId = picked ?? planned?.id ?? null;
  const otherDays = Object.entries(program.days).filter(([id]) => id !== dayId);

  const pickDay = (
    <ul className="mt-3 flex flex-wrap gap-2">
      {otherDays.map(([id, d]) => (
        <li key={id}>
          <ButtonLink href={`/train?day=${id}`} variant="secondary" size="sm">
            {d.title}
          </ButtonLink>
        </li>
      ))}
    </ul>
  );

  if (!dayId) {
    return (
      <div className="max-w-2xl pb-16">
        <p className="text-sm text-muted">
          {program.name} · phase {program.id}
        </p>
        <h1 className="mt-1 display text-3xl">Rest day</h1>
        <p className="mt-3 text-muted">Nothing is planned today. If you trained anyway, pick the day you did and log it.</p>
        {pickDay}
      </div>
    );
  }

  const [workout, sessions] = await Promise.all([todaysWorkout(services.repos, user.id, today, dayId), services.repos.workouts.sessions(user.id)]);
  const sheet = buildSheet(program, dayId, workout?.sets ?? [], sessions, today);
  const d = program.days[dayId]!;
  const logged = workout ? doneCount(workout.sets) : 0;
  const status = !workout ? 'Not started' : workout.endedAt ? `Finished at ${time(workout.endedAt, profile.timezone)} · ${setCount(logged)}` : `In progress · ${setCount(logged)} saved`;

  return (
    <div className="grid gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-12">
      <div className="min-w-0">
        <p className="text-sm text-muted">
          {program.name} · phase {program.id}
          {picked && picked !== planned?.id ? ` · not today's planned day` : ''}
        </p>
        <h1 className="mt-1 display text-3xl">{d.title}</h1>
        <p className="mt-1 text-muted">{d.focus}</p>
        <p className="mt-3 text-sm font-medium" role="status" aria-live="polite">
          {status}
        </p>
        <p className="mt-3 max-w-prose text-sm text-muted">
          Enter the weight and reps of each set, then save. A set with no reps does not count. Finish the workout when you are done; your plan review only
          counts finished workouts.
        </p>

        <div className="mt-8 space-y-4">
          {sheet.map((ex) => (
            <ExerciseCard key={ex.exerciseId} dayId={dayId} ex={ex} camera={env.cameraCoach && CAMERA_EXERCISES.has(ex.exerciseId)} />
          ))}
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <section aria-labelledby="finish-h" className="rounded-card border border-rule bg-surface p-5">
          <h2 id="finish-h" className="font-semibold">
            {workout?.endedAt ? 'Workout finished' : 'When you are done'}
          </h2>
          {workout?.endedAt ? (
            <p className="mt-2 text-sm text-muted">
              It counts in your plan review and strength markers. You can still correct a set and save it.{' '}
              <Link href="/today" className="font-medium text-teal underline underline-offset-4">
                Back to Today
              </Link>
            </p>
          ) : (
            <div className="mt-3">
              <FinishButton dayId={dayId} disabled={logged === 0} />
            </div>
          )}
        </section>
        <Disclosure summary="Log a different day" className="px-1">
          <p className="text-sm text-muted">If you swapped days this week, log the one you actually did.</p>
          {pickDay}
        </Disclosure>
      </aside>
    </div>
  );
}

function WorkoutSkeleton() {
  return (
    <div className="space-y-6 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading workout">
      <div className="space-y-2">
        <div className="h-4 w-40 rounded bg-sunk" />
        <div className="h-9 w-1/2 rounded-lg bg-sunk" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-48 rounded-card bg-sunk" />
      ))}
    </div>
  );
}
