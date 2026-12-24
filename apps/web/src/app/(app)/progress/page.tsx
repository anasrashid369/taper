import type { Metadata } from 'next';
import { Suspense } from 'react';
import { addDays, latestMeasurement, MEASURE_EVERY_DAYS, MEASUREMENT_SITES, measurementChange, shortDate, SITE_INFO } from '@taper/core';
import { ButtonLink } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { Empty } from '@/components/ui/empty';
import { requireContext } from '@/server/session';
import { BodyMap } from './body-map';
import { TapeSheet } from './measure-form';
import { signed, weightSeries } from './progress-model';
import { WeightChart } from './weight-chart';

export const metadata: Metadata = { title: 'Progress' };

export default function ProgressPage() {
  return (
    <div className="space-y-12 pb-16 md:pb-0">
      <header className="max-w-2xl">
        <h1 className="display text-4xl sm:text-5xl">Progress</h1>
        <p className="mt-3 text-muted">The scale says how much changed. The tape says where: a waist that grows faster than your chest and arms means the gain is mostly fat.</p>
      </header>
      <Suspense fallback={<ProgressSkeleton />}>
        <ProgressBody />
      </Suspense>
    </div>
  );
}

async function ProgressBody() {
  const { user, services, today } = await requireContext();
  const [weights, list] = await Promise.all([services.repos.body.weights(user.id), services.repos.body.measurements(user.id)]);
  const points = weightSeries(weights);
  const weighedToday = weights.some((w) => w.date === today);
  const latest = latestMeasurement(list);
  const change = measurementChange(list);
  const todays = list.find((m) => m.date === today) ?? null;
  const due = latest ? addDays(latest.date, MEASURE_EVERY_DAYS) : today;
  const isDue = due <= today && !todays;

  return (
    <>
      <section aria-labelledby="weight-h">
        <h2 id="weight-h" className="display mb-5 text-2xl">
          Weight
        </h2>
        {points.length >= 2 ? (
          <WeightChart points={points} />
        ) : (
          <Empty
            title={points.length ? 'One weigh-in so far' : 'No weigh-ins yet'}
            action={
              weighedToday ? undefined : (
                <ButtonLink href="/today" variant="primary">
                  Log today&apos;s weight
                </ButtonLink>
              )
            }
          >
            {weighedToday
              ? "Today's weight is in. Weigh in again tomorrow morning, after the toilet and before breakfast, and the trend line starts."
              : 'Weigh yourself each morning after the toilet and before breakfast. The trend line starts with your second weigh-in.'}
          </Empty>
        )}
      </section>

      <section aria-labelledby="tape-h" className="border-t border-rule pt-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="tape-h" className="display text-2xl">
              Tape checks
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              {todays ? 'Checked today.' : latest ? (isDue ? 'A check is due today.' : `Next check around ${shortDate(due)}.`) : 'Once a month, at the same five spots.'}
            </p>
          </div>
          {list.length > 0 && <TapeSheet today={todays} primary={isDue} />}
        </div>

        {change ? (
          <div className="grid items-start gap-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-12">
            <BodyMap delta={change.delta} />
            <section aria-labelledby="change-h">
              <p className="text-sm text-muted">
                {shortDate(change.from.date)} to {shortDate(change.to.date)}, {change.days} days
              </p>
              <h3 id="change-h" className="mt-1 text-lg font-semibold">
                What changed
              </h3>
              <table className="mt-3 w-full text-sm tabular">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th scope="col" className="pb-2 font-medium">Site</th>
                    <th scope="col" className="pb-2 text-right font-medium">Then</th>
                    <th scope="col" className="pb-2 text-right font-medium">Now</th>
                    <th scope="col" className="pb-2 text-right font-medium">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {MEASUREMENT_SITES.filter((s) => change.delta[s] !== undefined).map((s) => (
                    <tr key={s} className="border-t border-rule">
                      <th scope="row" className="py-2.5 text-left font-normal">{SITE_INFO[s].label}</th>
                      <td className="py-2.5 text-right text-muted">{change.from.cm[s]}</td>
                      <td className="py-2.5 text-right">{change.to.cm[s]}</td>
                      <td className={`py-2.5 text-right font-semibold ${change.delta[s]! > 0 ? 'text-teal' : ''}`}>{signed(change.delta[s]!)} cm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        ) : latest ? (
          <Empty title="One tape check so far">
            Your first check was on {shortDate(latest.date)}. The comparison appears after your next one, around {shortDate(due)}.
          </Empty>
        ) : (
          <Empty title="No tape checks yet" action={<TapeSheet today={null} primary />}>
            Five measurements once a month show where your weight is going. It takes about two minutes.
          </Empty>
        )}

        {list.length > 0 && (
          <Disclosure summary={`All checks (${list.length})`} className="mt-8 border-t border-rule pt-2">
            <ol className="space-y-3 text-sm">
              {[...list].reverse().map((m) => (
                <li key={m.date} className="border-l-2 border-rule pl-3">
                  <p className="text-xs text-muted">{shortDate(m.date)}</p>
                  <p className="tabular">
                    {MEASUREMENT_SITES.filter((s) => m.cm[s] !== undefined)
                      .map((s) => `${SITE_INFO[s].label} ${m.cm[s]}`)
                      .join(' · ')}
                  </p>
                </li>
              ))}
            </ol>
          </Disclosure>
        )}
      </section>
    </>
  );
}

function ProgressSkeleton() {
  return (
    <div className="space-y-12 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading progress">
      <div>
        <div className="mb-5 h-7 w-28 rounded-lg bg-sunk" />
        <div className="flex gap-10">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-20 rounded bg-sunk" />
              <div className="h-7 w-16 rounded bg-sunk" />
            </div>
          ))}
        </div>
        <div className="mt-8 h-56 rounded-lg bg-sunk sm:h-64" />
      </div>
      <div className="border-t border-rule pt-10">
        <div className="mb-6 h-7 w-36 rounded-lg bg-sunk" />
        <div className="grid gap-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-12">
          <div className="mx-auto h-64 w-40 rounded-2xl bg-sunk" />
          <div className="space-y-px">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-sunk first:rounded-t-lg last:rounded-b-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
