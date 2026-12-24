import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BULK_MISTAKES, EXERCISE_BY_ID, FACE_MYTHS, FACE_WORKS, LOOK_GOALS, LOOK_POINTS, NECK_BLOCK, NECK_RULES, SEE_A_DOCTOR } from '@taper/core';
import { Disclosure } from '@/components/ui/disclosure';

export const metadata: Metadata = { title: 'Building the look' };

const Bullets = ({ items }: { items: readonly string[] }) => (
  <ul className="list-disc space-y-2 pl-5 text-sm text-muted marker:text-rule-strong">
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

const Section = ({ title, open = false, children }: { title: string; open?: boolean; children: ReactNode }) => (
  <Disclosure summary={<span className="text-lg font-semibold">{title}</span>} defaultOpen={open} className="py-3">
    <div className="space-y-4 pb-4">{children}</div>
  </Disclosure>
);

/** Static guide: the same for everyone, so it is prerendered. */
export default function LookPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <p className="text-muted">
        A wide, lean look comes from big lats and shoulders, a full chest and a waist that stays small. Here is what builds it, and what does not.
      </p>
      <div className="divide-y divide-rule border-y border-rule">

      <Section title="What builds the V-taper" open>
        {/* Scrolls sideways on narrow phones, so it takes focus and arrow keys can scroll it. */}
        <div className="overflow-x-auto rounded-lg focus-visible:outline-2 focus-visible:outline-teal" tabIndex={0} role="region" aria-label="What builds each part, as a table">
          <table className="w-full min-w-md text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="pb-2 font-medium">Goal</th>
                <th scope="col" className="pb-2 font-medium">Key exercises</th>
                <th scope="col" className="pb-2 text-right font-medium">Hard sets a week</th>
              </tr>
            </thead>
            <tbody>
              {LOOK_GOALS.map((g) => (
                <tr key={g.goal} className="border-t border-rule align-top">
                  <th scope="row" className="py-2 pr-3 text-left font-medium">{g.goal}</th>
                  <td className="py-2 pr-3 text-muted">{g.exercises}</td>
                  <td className="py-2 text-right tabular">{g.sets}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">Set counts apply from Phase 2. In Phase 1 the programme already covers them.</p>
        <Bullets items={LOOK_POINTS} />
      </Section>

      <Section title="Neck training">
        <p className="text-sm text-muted">
          A thicker neck is a real, trainable change: it makes the shoulders look wider and the head better balanced. Expect 6-12 months before it shows,
          and measure your neck monthly on the Progress page.
        </p>
        <ul className="space-y-1.5 text-sm">
          {NECK_BLOCK.map((e) => (
            <li key={e.exerciseId} className="flex justify-between gap-3">
              <span>{EXERCISE_BY_ID.get(e.exerciseId)?.name ?? e.exerciseId}</span>
              <span className="text-muted tabular">
                {e.sets} × {e.reps[0]}–{e.reps[1]}
                {e.note === 'Per side' ? ' per side' : ''}
              </span>
            </li>
          ))}
        </ul>
        <h3 className="pt-2 text-sm font-medium">Safety rules</h3>
        <Bullets items={NECK_RULES} />
      </Section>

      <Section title="Jawline and face: what works">
        <p className="text-sm text-muted">
          By your twenties the facial bones are almost fully grown, so exercises do not reshape them. What changes how the jaw looks is fat, the neck,
          posture and grooming.
        </p>
        <dl className="space-y-3 text-sm">
          {FACE_WORKS.map((f) => (
            <div key={f.change}>
              <dt className="font-medium">{f.change}</dt>
              <dd className="text-muted">{f.how}</dd>
            </div>
          ))}
        </dl>
        <h3 className="pt-2 text-sm font-medium">No good evidence</h3>
        <Bullets items={FACE_MYTHS} />
      </Section>

      <Section title="Common mistakes">
        <Bullets items={BULK_MISTAKES} />
      </Section>

      <Section title="When to see a doctor">
        <Bullets items={SEE_A_DOCTOR} />
        <p className="text-xs text-muted">General guidance, not medical advice. A check-up before you start gives you baseline blood results to compare against later.</p>
      </Section>
      </div>
    </div>
  );
}
