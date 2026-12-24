import type { Metadata } from 'next';
import { Suspense } from 'react';
import { addDays, latestMeasurement, MEASURE_EVERY_DAYS, MEASUREMENT_SITES, measurementChange, shortDate, signedChange, SITE_INFO } from '@taper/core';
import { Card, CardHeader } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { requireContext } from '@/server/session';
import { MeasureForm } from './measure-form';

export const metadata: Metadata = { title: 'Progress' };

export default function ProgressPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Progress</h1>
        <p className="mt-2 text-muted">The scale says how much you gained. The tape says what it was: a waist that grows faster than your chest and arms means fat.</p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-sunk" />}>
        <Measurements />
      </Suspense>
    </div>
  );
}

async function Measurements() {
  const { user, services, today } = await requireContext();
  const list = await services.repos.body.measurements(user.id);
  const latest = latestMeasurement(list);
  const change = measurementChange(list);
  const todays = list.find((m) => m.date === today) ?? null;
  const due = latest ? addDays(latest.date, MEASURE_EVERY_DAYS) : today;

  return (
    <>
      {change && (
        <Card aria-labelledby="change-h">
          <CardHeader eyebrow={`${shortDate(change.from.date)} to ${shortDate(change.to.date)}, ${change.days} days`} title={<span id="change-h">What changed</span>} />
          <table className="w-full text-sm tabular">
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
                  <th scope="row" className="py-2 text-left font-normal">{SITE_INFO[s].label}</th>
                  <td className="py-2 text-right text-muted">{change.from.cm[s]}</td>
                  <td className="py-2 text-right">{change.to.cm[s]}</td>
                  <td className="py-2 text-right font-medium">{signedChange(change.delta[s]!, 1)} cm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card>
        <CardHeader
          eyebrow={latest ? (due <= today ? 'Due today' : `Next check around ${shortDate(due)}`) : 'Once a month'}
          title={todays ? "Today's tape check" : 'Add a tape check'}
        />
        <p className="mb-5 text-sm text-muted">Measure in the morning before breakfast, at the same spots each time. Leave out any site you skip.</p>
        <MeasureForm today={todays} />
      </Card>

      {list.length > 0 && (
        <Card>
          <Disclosure summary={`All checks (${list.length})`}>
            <ol className="mt-2 space-y-3 text-sm">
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
        </Card>
      )}
    </>
  );
}
