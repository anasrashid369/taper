import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { shortDate } from '@taper/core';
import { requireContext } from '@/server/session';
import { GoalForm } from './goal-form';
import { MealPrefsForm } from './meal-prefs-form';
import { TargetsForm } from './targets-form';

export const metadata: Metadata = { title: 'Settings' };

const SECTIONS = [
  { id: 'goal', title: 'Your goal', blurb: 'What the plan is working towards. It sets your calories and which rules review your progress.' },
  { id: 'targets', title: 'Daily targets', blurb: 'The numbers the plan holds you to. The plan review changes them by the adjustment step.' },
  { id: 'meals', title: 'Meals', blurb: 'How the eating plan builds your meals.' },
  { id: 'history', title: 'Plan changes', blurb: 'Every change the plan made, newest first.' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

/** One group: its title and a line on what it does on the left, the controls on the right. */
function Group({ id, children }: { id: SectionId; children: ReactNode }) {
  const s = SECTIONS.find((x) => x.id === id)!;
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-24 gap-5 border-t border-rule py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
      <div>
        <h2 id={`${id}-h`} className="text-lg font-semibold">
          {s.title}
        </h2>
        <p className="mt-1 text-sm text-muted">{s.blurb}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

async function Settings() {
  const { user, profile, services } = await requireContext();
  const history = await services.repos.coach.history(user.id, 20);
  const targets = { kcal: profile.kcal, protein: profile.protein, fat: profile.fat, carbs: profile.carbs, kcalStep: profile.kcalStep };
  return (
    <div>
      <Group id="goal">
        <GoalForm current={profile.goal} />
      </Group>
      <Group id="targets">
        {/* Remount when the server changes the numbers (a goal change), so the inputs show them. */}
        <TargetsForm key={Object.values(targets).join('-')} values={targets} />
      </Group>
      <Group id="meals">
        <MealPrefsForm lowFatMeals={profile.lowFatMeals} />
      </Group>
      <Group id="history">
        {history.length ? (
          <ol className="space-y-3 text-sm">
            {history.slice(0, 5).map((h, i) => (
              <HistoryItem key={i} date={h.date} text={h.text} />
            ))}
            {history.length > 5 && (
              <li>
                <details className="group">
                  <summary className="cursor-pointer list-none py-1 text-sm font-medium text-teal [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show {history.length - 5} older</span>
                    <span className="hidden group-open:inline">Show fewer</span>
                  </summary>
                  <ol className="mt-3 space-y-3">
                    {history.slice(5).map((h, i) => (
                      <HistoryItem key={i} date={h.date} text={h.text} />
                    ))}
                  </ol>
                </details>
              </li>
            )}
          </ol>
        ) : (
          <p className="rounded-card border border-dashed border-rule-strong/70 px-4 py-5 text-sm text-muted">
            Nothing yet. When the plan raises or lowers a target, or you change one here, it is listed with the date.
          </p>
        )}
      </Group>
    </div>
  );
}

function HistoryItem({ date, text }: { date: string; text: string }) {
  return (
    <li className="border-l-2 border-rule pl-3">
      <p className="text-xs text-muted tabular">{shortDate(date)}</p>
      <p>{text}</p>
    </li>
  );
}

export default function SettingsPage() {
  return (
    <div className="pb-16 md:pb-0">
      <h1 className="display text-4xl sm:text-5xl">Settings</h1>
      <div className="mt-10 grid gap-8 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="Settings sections" className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          <ul className="space-y-1 border-l border-rule">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-muted hover:border-teal hover:text-ink">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Suspense fallback={<SettingsSkeleton />}>
          <Settings />
        </Suspense>
      </div>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="motion-safe:animate-pulse" aria-busy="true" aria-label="Loading settings">
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-5 border-t border-rule py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
          <div className="space-y-2">
            <div className="h-5 w-32 rounded bg-sunk" />
            <div className="h-3 w-44 rounded bg-sunk" />
          </div>
          <div className="h-36 rounded-card bg-sunk" />
        </div>
      ))}
    </div>
  );
}
