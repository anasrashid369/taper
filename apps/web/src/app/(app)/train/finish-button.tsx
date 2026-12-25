'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { finishWorkout } from './actions';

/** Ends today's workout so the review and the strength markers count it. */
export function FinishButton({ dayId, disabled }: { dayId: string; disabled: boolean }) {
  const [state, formAction, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(finishWorkout(fd)), null);
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="dayId" value={dayId} />
      <Button type="submit" disabled={pending || disabled} aria-describedby="finish-msg">
        {pending ? 'Finishing' : 'Finish workout'}
      </Button>
      <p id="finish-msg" role="status" className={`min-h-5 text-sm ${state?.ok === false ? 'text-bad' : 'text-muted'}`}>
        {state ? (state.ok ? state.message : state.error) : disabled ? 'Save at least one set first.' : ''}
      </p>
    </form>
  );
}
