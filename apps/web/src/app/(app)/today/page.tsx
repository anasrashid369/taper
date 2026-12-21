import type { Metadata } from 'next';
import { Suspense } from 'react';
import { addDays, averageWeight, currentProgram, EXERCISE_BY_ID, needsAttention, plannedDay, PROGRAMS, signedChange, sumMacros } from '@taper/core';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardHeader, Meter, Stat } from '@/components/ui/card';
import { requireContext } from '@/server/session';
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

  return (
    <div className="space-y-8">
      {user.isDemo && (
        <p className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          You are in the demo, with eight weeks of sample data. <a href="/login" className="font-medium underline underline-offset-4">Create an account</a> to keep what you log.
        </p>
      )}
      <header>
        <p className="font-mono text-xs tracking-wider text-muted uppercase">{longDate(today)}</p>
        <h1 className="mt-1 font-serif text-4xl sm:text-5xl">
          {user.isDemo ? 'Good to see you.' : `Hi ${first}.`}{' '}
          <span className="text-muted">{todo ? `${todo} ${todo === 1 ? 'thing needs' : 'things need'} you.` : 'You are on plan.'}</span>
        </h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="review-h" className="space-y-3">
          <h2 id="review-h" className="font-serif text-2xl">
            Your plan review
          </h2>
          <AdviceList advice={advice} />
        </section>

        <div className="space-y-6">
          <Card>
            <CardHeader eyebrow={`${program.name} · phase ${program.id}`} title={session ? session.title : 'Rest day'} />
            {session ? (
              <>
                <p className="text-sm text-muted">{session.focus}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {session.exercises.slice(0, 5).map((e) => (
                    <li key={e.exerciseId} className="flex justify-between gap-3">
                      <span>{EXERCISE_BY_ID.get(e.exerciseId)?.name ?? e.exerciseId}</span>
                      <span className="font-mono text-muted">
                        {e.sets}×{e.reps[0]}–{e.reps[1]}
                      </span>
                    </li>
                  ))}
                  {session.exercises.length > 5 && <li className="text-muted">and {session.exercises.length - 5} more</li>}
                </ul>
                <ButtonLink href="/train" className="mt-4 w-full">
                  Start session
                </ButtonLink>
              </>
            ) : (
              <p className="text-sm text-muted">Recovery is when muscle is built. Eat your target and get to bed on time.</p>
            )}
          </Card>

          <Card>
            <CardHeader eyebrow="Food today" title={`${Math.round(eaten.kcal).toLocaleString('en-US')} of ${profile.kcal.toLocaleString('en-US')} kcal`} />
            <div className="space-y-3">
              <Meter value={eaten.kcal} max={profile.kcal} label="Calories eaten against target" />
              <div className="flex items-center justify-between text-sm">
                <span>Protein</span>
                <span className="font-mono">
                  {Math.round(eaten.protein)} / {profile.protein} g
                </span>
              </div>
              <Meter value={eaten.protein} max={profile.protein} label="Protein eaten against target" />
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Body" title="Log today" />
            <div className="mb-5 grid grid-cols-2 gap-4">
              <Stat label="7-day average" value={avg ? avg.toFixed(1) : '–'} unit="kg" hint={avg && avgBefore ? `${signedChange(avg - avgBefore)} kg vs last week` : 'Weigh in daily for a trend'} />
              <Stat label="Sleep last night" value={sleep.find((s) => s.date === today)?.hours ?? '–'} unit="h" />
            </div>
            <div className="space-y-2">
              <QuickLog action={logWeight} name="kg" label="Morning weight" unit="kg" step="0.1" placeholder="59.4" defaultValue={todayWeight} />
              <QuickLog action={logSleep} name="hours" label="Hours slept" unit="h" step="0.5" placeholder="7.5" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="animate-pulse space-y-8" aria-label="Loading today">
      <div className="h-16 w-2/3 rounded-lg bg-sunk" />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-sunk" />
          ))}
        </div>
        <div className="space-y-6">
          <div className="h-56 rounded-xl bg-sunk" />
          <div className="h-40 rounded-xl bg-sunk" />
        </div>
      </div>
    </div>
  );
}
