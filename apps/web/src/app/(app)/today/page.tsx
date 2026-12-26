import type { Metadata } from 'next';
import { Suspense } from 'react';
import { addDays, averageWeight, currentProgram, EXERCISE_BY_ID, nextMeal, plannedDay, PROGRAMS, recipeMacros, signedChange, sumMacros } from '@taper/core';
import Link from 'next/link';
import { CountUp } from '@/components/motion/count-up';
import { ButtonLink } from '@/components/ui/button';
import { Meter, Stat } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { timeIn } from '@/server/clock';
import { requireContext } from '@/server/session';
import { ShakeButton } from '../plan/eat/shake-button';
import { setCount } from '../train/workout-fields';
import { logSleep, logWeight } from './actions';
import { LogSheet } from './log-sheet';
import { QuickLog } from './quick-log';
import { TodayReview } from './review';
import { env } from '@/server/env';
import { displayText, evidenceFor, splitReview } from './today-model';

export const metadata: Metadata = { title: 'Today' };

const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const n = (v: number) => Math.round(v).toLocaleString('en-US');

export default function TodayPage() {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const { user, profile, services, today } = await requireContext();
  const [{ advice, context }, entries, recent] = await Promise.all([
    services.plan.reviewWithContext(user.id, today),
    services.repos.food.entries(user.id, today),
    services.repos.workouts.recent(user.id, 5),
  ]);
  const { actionable, onTrack } = splitReview(advice);
  const items = actionable.map((a) => ({ advice: a, evidence: evidenceFor(a, context) }));

  const program = currentProgram(PROGRAMS, profile.startDate, today, profile.programOverride);
  const session = plannedDay(program, today);
  const logged = recent.find((w) => w.date === today) ?? null;
  const loggedSets = logged ? logged.sets.filter((s) => s.done && s.reps > 0).length : 0;
  const workoutHref = logged?.dayId && logged.dayId !== session?.id ? `/train?day=${logged.dayId}` : '/train';
  const eaten = sumMacros(entries);
  const weights = context.weights;
  const todayWeight = weights.find((w) => w.date === today)?.kg;
  const sleptLast = context.sleep.find((s) => s.date === today)?.hours;
  const avg = averageWeight(weights, today);
  const avgBefore = averageWeight(weights, addDays(today, -7));
  const kcalLeft = profile.kcal - Math.round(eaten.kcal);
  const meal = profile.goal === 'lean-bulk' ? nextMeal(timeIn(profile.timezone)) : null;
  // Amber on the calorie bar only when a rule says intake needs action; any other overage stays neutral.
  const intakeFlagged = actionable.some((a) => a.id === 'eat');
  const first = user.name.split(' ')[0];

  const quickLog = (prefix: string) => (
    <div className="grid gap-2">
      <QuickLog idPrefix={prefix} action={logWeight} name="kg" label="Morning weight" unit="kg" step="0.1" placeholder="72.4" defaultValue={todayWeight} />
      <QuickLog idPrefix={prefix} action={logSleep} name="hours" label="Hours slept" unit="h" step="0.5" placeholder="7.5" defaultValue={sleptLast} />
    </div>
  );

  return (
    // On phones the day's numbers come straight after the review; on wide screens they sit in a second column.
    <div className="grid gap-10 pb-16 md:pb-0 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-12">
      <div className="min-w-0 lg:col-start-1">
        <TodayReview
          date={longDate(today)}
          greeting={user.isDemo ? 'Good to see you.' : `Hi ${first}.`}
          demoNote={
            user.isDemo ? (
              <p className="mt-3 text-sm text-muted">
                You are in the demo, with eight weeks of sample data.{' '}
                <a href="/login" className="font-medium text-teal underline underline-offset-4">
                  Create an account
                </a>{' '}
                to keep what you log.
              </p>
            ) : null
          }
          items={items}
          onTrack={onTrack}
          cameraLab={env.cameraCoach}
          weighInsNeeded={Math.max(0, context.thresholds.minWeighIns - context.weights.filter((w) => w.date >= addDays(today, -21)).length)}
        />
      </div>


      <aside aria-labelledby="glance-h" className="space-y-6 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <h2 id="glance-h" className="sr-only">
          Today at a glance
        </h2>
        <section aria-labelledby="kcal-h" className="rounded-card border border-rule bg-surface p-5">
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <h3 id="kcal-h" className="font-medium tabular">
              {n(eaten.kcal)} of <CountUp value={profile.kcal} /> kcal
            </h3>
            <span className="text-sm text-muted tabular">{kcalLeft > 0 ? `${n(kcalLeft)} to go` : 'Target reached'}</span>
          </div>
          <Meter value={eaten.kcal} max={profile.kcal} label="Calories eaten against target" attention={intakeFlagged} />
          <div className="mt-4 mb-2.5 flex items-baseline justify-between gap-3">
            <h3 className="font-medium tabular">
              {n(eaten.protein)} of {profile.protein} g protein
            </h3>
          </div>
          <Meter value={eaten.protein} max={profile.protein} label="Protein eaten against target" />
          <ButtonLink href="/food" variant="secondary" size="sm" className="mt-4">
            Log food
          </ButtonLink>
          {meal && (
            <div className="mt-5 border-t border-rule pt-4">
              <p className="text-sm text-muted">
                Next meal, {meal.time} · about {n(recipeMacros(meal.items).kcal)} kcal
              </p>
              <p className="mt-0.5 font-medium">{meal.title}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <ShakeButton variant="secondary" label="Log a shake (560 kcal)" />
                <Link href="/plan/eat" className="text-sm font-medium text-teal underline underline-offset-4">
                  See the whole day
                </Link>
              </div>
            </div>
          )}
        </section>

        <div className="grid grid-cols-2 gap-4 px-1">
          <Stat label="Weight, 7-day average" value={avg ? avg.toFixed(1) : '–'} unit="kg" hint={avg && avgBefore ? displayText(`${signedChange(avg - avgBefore)} kg vs last week`) : 'Weigh in daily for a trend'} />
          <Stat label="Sleep last night" value={sleptLast ?? '–'} unit="h" />
        </div>

        <section aria-labelledby="log-h" className="hidden rounded-card border border-rule p-5 md:block">
          <h3 id="log-h" className="mb-3 font-medium">
            Log for today
          </h3>
          {quickLog('quick')}
        </section>
      </aside>

      <section aria-labelledby="session-h" className="min-w-0 border-t border-rule pt-8 lg:col-start-1">
          <p className="text-sm text-muted">
            {program.name} · phase {program.id}
          </p>
          <h2 id="session-h" className="mt-1 display text-xl">
            {session ? session.title : 'Rest day'}
          </h2>
          {session ? (
            <>
              <p className="mt-1 text-muted">
                {session.focus} · {session.exercises.length} exercises
              </p>
              <Disclosure summary="See the exercises" defaultOpen className="mt-3">
                <ol className="divide-y divide-rule rounded-card border border-rule text-sm">
                  {session.exercises.map((e) => (
                    <li key={e.exerciseId} className="flex justify-between gap-3 px-4 py-2.5">
                      <span>{EXERCISE_BY_ID.get(e.exerciseId)?.name ?? e.exerciseId}</span>
                      <span className="text-muted tabular">
                        {e.sets} × {e.reps[0] === e.reps[1] ? e.reps[0] : `${e.reps[0]}–${e.reps[1]}`}
                      </span>
                    </li>
                  ))}
                </ol>
              </Disclosure>
            </>
          ) : (
            <p className="mt-1 text-muted">Recovery is when muscle is built. Eat your target and get to bed on time.</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <ButtonLink href={workoutHref} variant={session && !logged?.endedAt ? 'primary' : 'secondary'}>
              {logged ? (logged.endedAt ? 'See the workout' : 'Continue the workout') : session ? 'Log this workout' : 'Log a workout anyway'}
            </ButtonLink>
            {logged && (
              <span className="text-sm text-muted">
                {logged.endedAt ? `Finished: ${setCount(loggedSets)} logged.` : `In progress: ${setCount(loggedSets)} saved.`}
              </span>
            )}
          </div>
      </section>

      <LogSheet>{quickLog('sheet')}</LogSheet>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12" aria-busy="true" aria-label="Loading today">
      <div className="space-y-8 motion-safe:animate-pulse">
        <div className="space-y-2">
          <div className="h-4 w-40 rounded bg-sunk" />
          <div className="h-9 w-3/4 rounded-lg bg-sunk" />
        </div>
        <div className="h-64 rounded-card bg-sunk" />
        <div className="space-y-px">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 bg-sunk first:rounded-t-card last:rounded-b-card" />
          ))}
        </div>
      </div>
      <div className="space-y-6 motion-safe:animate-pulse">
        <div className="h-44 rounded-card bg-sunk" />
        <div className="h-16 rounded-card bg-sunk" />
      </div>
    </div>
  );
}
