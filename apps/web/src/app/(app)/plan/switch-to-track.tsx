'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { changeGoal } from '../settings/actions';

export function SwitchToTrack() {
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(changeGoal(fd)), null);
  return (
    <form action={action} className="mt-4 flex flex-wrap items-center gap-3">
      <input type="hidden" name="goal" value="lean-bulk" />
      <Button type="submit" disabled={pending}>
        {pending ? 'Switching…' : 'Switch to this track'}
      </Button>
      <p role="status" className={`text-sm ${state?.ok ? 'text-good' : 'text-bad'}`}>
        {state ? (state.ok ? state.message : state.error) : ''}
      </p>
    </form>
  );
}
