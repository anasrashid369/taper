import type { ActionResult } from '@/server/actions/safe-action';

export const UNREACHABLE = 'Could not reach Taper. Check your connection, then try again.';

/**
 * A server action that never answered (a dropped connection, a server restart) becomes an ordinary
 * error result, so the form keeps what was typed and says what happened instead of failing.
 */
export function reach<T>(call: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return call.catch(() => ({ ok: false as const, error: UNREACHABLE }));
}
