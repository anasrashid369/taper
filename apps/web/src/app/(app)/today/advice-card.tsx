'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import type { Advice } from '@taper/core';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { actOnAdvice, dismissAdvice } from './actions';

const TONE: Record<Advice['severity'], { label: string; dot: string }> = {
  act: { label: 'Do this', dot: 'bg-accent' },
  watch: { label: 'Keep an eye on', dot: 'bg-warn' },
  good: { label: 'Going well', dot: 'bg-good' },
};

const ROUTES = { food: '/food', train: '/train', coach: '/coach', posture: '/progress' } as const;

export function AdviceCard({ advice }: { advice: Advice }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const toast = useToast();
  const tone = TONE[advice.severity];
  const action = advice.action;

  const run = (fn: typeof actOnAdvice) =>
    start(async () => {
      const r = await fn({ id: advice.id });
      // The card usually disappears once its action is done, so confirm at page level.
      toast(r.ok ? (r.message ?? 'Done.') : r.error, r.ok ? 'good' : 'bad');
    });

  return (
    <article className="rounded-xl border border-rule bg-surface p-4 sm:p-5" aria-busy={pending}>
      <p className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-muted uppercase">
        <span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-hidden />
        {tone.label}
      </p>
      <h3 className="mt-2 text-lg leading-snug font-medium">{advice.title}</h3>
      <p className="mt-1.5 text-muted">{advice.body}</p>
      {(action || advice.severity !== 'good') && (
        <div className="mt-4 flex flex-wrap gap-2">
          {action &&
            (action.action.type === 'navigate' ? (
              <Button size="sm" onClick={() => router.push(ROUTES[action.action.type === 'navigate' ? action.action.to : 'train'])}>
                {action.label}
              </Button>
            ) : (
              <Button size="sm" disabled={pending} onClick={() => run(actOnAdvice)}>
                {pending ? 'Working…' : action.label}
              </Button>
            ))}
          {advice.severity !== 'good' && advice.id !== 'deload-on' && (
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(dismissAdvice)}>
              Not now
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
