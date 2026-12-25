'use client';
import { useActionState } from 'react';
import { reach } from '@/lib/reach';
import type { ActionResult } from '@/server/actions/safe-action';
import { removeFood } from './actions';

/** Removes one logged entry. The row disappears when the refreshed list arrives. */
export function RemoveButton({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState(async (_: ActionResult | null, fd: FormData) => reach(removeFood(fd)), null);
  return (
    <form action={action} className="shrink-0">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="rounded-md px-2 py-1 text-sm text-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-60">
        {pending ? 'Removing…' : 'Remove'}
        <span className="sr-only"> {name}</span>
      </button>
      {state?.ok === false && (
        <p className="text-xs text-bad" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
