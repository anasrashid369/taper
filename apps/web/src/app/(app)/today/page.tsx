import type { Metadata } from 'next';
import { Suspense } from 'react';
import { addDays, averageWeight, currentProgram, EXERCISE_BY_ID, needsAttention, nextMeal, plannedDay, PROGRAMS, recipeMacros, signedChange, sumMacros } from '@taper/core';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { Card, Meter, Stat } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { timeIn } from '@/server/clock';
import { requireContext } from '@/server/session';
import { ShakeButton } from '../plan/eat/shake-button';
import { AdviceList } from './advice-list';
import { logSleep, logWeight } from './actions';
import { QuickLog } from './quick-log';

export const metadata: Metadata = { title: 'Today' };

const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export default function TodayPage() {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const { user, profile, services, today } = await requireContext();
  const [advice, weights, entries, sleep] = await Promise.all([
    services.plan.review(user.id, today),
    services.repos.body.weights(user.id, addDays(today, -13)),
    services.repos.food.entries(user.id, today),
    services.repos.body.sleep(user.id, today),
  ]);
  const program = currentProgram(PROGRAMS, profile.startDate, today, profile.programOverride);
  const session = plannedDay(program, today);
  const eaten = sumMacros(entries);
  const todayWeight = weights.find((w) => w.date === today)?.kg;
  const avg = averageWeight(weights, today);
  const avgBefore = averageWeight(weights, addDays(today, -7));
  const todo = needsAttention(advice);
  const first = user.name.split(' ')[0];

  const sleptLast = sleep.find((s) => s.date === today)?.hours;
  const kcalLeft = profile.kcal - Math.round(eaten.kcal);
  const meal = profile.goal === 'lean-bulk' ? nextMeal(timeIn(profile.timezone)) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header>
        <p className="text-sm text-muted">{longDate(today)}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {user.isDemo ? 'Good to see you.' : `Hi ${first}.`}{' '}
          <span className="text-muted">{todo ? `${todo} ${todo === 1 ? 'thing needs' : 'things need'} you.` : 'You are on plan.'}</span>
        </h1>
        {user.isDemo && (
          <p className="mt-3 text-sm text-muted">
            You are in the demo, with eight weeks of sample data.{' '}
            <a href="/login" className="font-medium text-accent-ink underline underline-offset-4">
              Create an account
            </a>{' '}
            to keep what you log.
          </p>
        )}
      </header>

      <section aria-labelledby="review-h" className="space-y-3">
        <h2 id="review-h" className="font-display text-xl font-semibold tracking-tight">
          Your plan review
        </h2>
        <AdviceList advice={advice} visible={2} />
      </section>

      <section aria-labelledby="session-h">
        <Card>
          <p className="text-sm text-muted">
            {program.name} · phase {program.id}
          </p>
          <h2 id="session-h" className="mt-1 font-display text-xl font-semibold tracking-tight">
            {session ? session.title : 'Rest day'}
          </h2>
          {session ? (
            <>
              <p className="mt-1 text-muted">
                {session.focus} · {session.exercises.length} exercises
              </p>
              <ButtonLink href="/train" className="mt-5 w-full sm:w-auto">
                Start session
              </ButtonLink>
              <Disclosure summary="See the exercises" className="mt-4 border-t border-rule pt-2">
                <ul className="space-y-1.5 text-sm">
                  {session.exercises.map((e) => (
                    <li key={e.exerciseId} className="flex justify-between gap-3">
                      <span>{EXERCISE_BY_ID.get(e.exerciseId)?.name ?? e.exerciseId}</span>
                      <span className="text-muted tabular">
                        {e.sets} × {e.reps[0]}–{e.reps[1]}
                      </span>
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </>
          ) : (
            <p className="mt-1 text-muted">Recovery is when muscle is built. Eat your target and get to bed on time.</p>
          )}
        </Card>
      </section>

      <section aria-labelledby="glance-h" className="space-y-3">
        <h2 id="glance-h" className="font-display text-xl font-semibold tracking-tight">
          Today at a glance
        </h2>
        <Card className="space-y-6">
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className="font-medium">
                {Math.round(eaten.kcal).toLocaleString('en-US')} of {profile.kcal.toLocaleString('en-US')} kcal
              </h3>
              <span className="text-sm text-muted">{kcalLeft > 0 ? `${kcalLeft.toLocaleString('en-US')} to go` : 'Target reached'}</span>
            </div>
            <Meter value={eaten.kcal} max={profile.kcal} label="Calories eaten against target" />
            <p className="mt-2 text-sm text-muted tabular">
              Protein {Math.round(eaten.protein)} of {profile.protein} g
            </p>
          </div>
          {meal && (
            <div className="border-t border-rule pt-5">
              <p className="text-sm text-muted">
                Next meal, {meal.time} · about {Math.round(recipeMacros(meal.items).kcal)} kcal
              </p>
              <p className="mt-0.5 font-medium">{meal.title}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <ShakeButton variant="secondary" label="Log a shake (560 kcal)" />
                <Link href="/plan/eat" className="text-sm font-medium text-accent-ink underline underline-offset-4">
                  See the whole day
                </Link>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 border-t border-rule pt-5">
            <Stat label="Weight, 7-day average" value={avg ? avg.toFixed(1) : '–'} unit="kg" hint={avg && avgBefore ? `${signedChange(avg - avgBefore)} kg vs last week` : 'Weigh in daily for a trend'} />
            <Stat label="Sleep last night" value={sleptLast ?? '–'} unit="h" />
          </div>
          <Disclosure summary="Log weight and sleep" defaultOpen={todayWeight === undefined} className="border-t border-rule pt-2">
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
              <QuickLog action={logWeight} name="kg" label="Morning weight" unit="kg" step="0.1" placeholder="72.4" defaultValue={todayWeight} />
              <QuickLog action={logSleep} name="hours" label="Hours slept" unit="h" step="0.5" placeholder="7.5" defaultValue={sleptLast} />
            </div>
          </Disclosure>
        </Card>
      </section>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse space-y-10" aria-label="Loading today">
      <div className="h-16 w-2/3 rounded-lg bg-sunk" />
      <div className="space-y-3">
        {[0, 1].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-sunk" />
        ))}
      </div>
      <div className="h-40 rounded-2xl bg-sunk" />
      <div className="h-56 rounded-2xl bg-sunk" />
    </div>
  );
}
