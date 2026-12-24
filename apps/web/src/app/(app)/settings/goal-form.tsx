'use client';
import { useActionState, useState } from 'react';
import { GOAL_INFO, GOALS, type Goal } from '@taper/core';
import { Button } from '@/components/ui/button';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { changeGoal } from './actions';

export function GoalForm({ current }: { current: Goal }) {
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(changeGoal(fd)), null);
  const [goal, setGoal] = useState<Goal>(current);
  return (
    <form action={action} className="space-y-4">
      <div role="radiogroup" aria-label="Goal" className="grid gap-2 sm:grid-cols-2">
        {GOALS.map((g) => (
          <label key={g} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal ${goal === g ? 'border-teal bg-surface ring-1 ring-teal' : 'border-rule-strong/60 hover:border-rule-strong'}`}>
            <input type="radio" name="goal" value={g} checked={goal === g} onChange={() => setGoal(g)} className="size-4 accent-(--teal)" />
            <span className="font-medium">{GOAL_INFO[g].label}</span>
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">{GOAL_INFO[goal].blurb} Changing goal resets your daily targets from your latest weigh-in.</p>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending || goal === current}>
          {pending ? 'Saving…' : 'Change goal'}
        </Button>
        <p role="status" className={`text-sm ${state?.ok ? 'text-good' : 'text-bad'}`}>
          {state ? (state.ok ? state.message : state.error) : ''}
        </p>
      </div>
    </form>
  );
}
