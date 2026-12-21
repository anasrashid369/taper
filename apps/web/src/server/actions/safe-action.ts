import 'server-only';
import { z } from 'zod';
import { requireContext } from '../session';

export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

type Ctx = Awaited<ReturnType<typeof requireContext>>;

/** Error whose message is safe to show the user. Anything else is logged and replaced with a generic message. */
export class UserFacingError extends Error {}

/**
 * Wraps a Server Action: authenticates, validates input with zod, and turns failures into
 * a result the form can show. Server Actions are public endpoints, so every one goes through this.
 */
export function safeAction<S extends z.ZodType, T = undefined>(schema: S, run: (input: z.infer<S>, ctx: Ctx) => Promise<ActionResult<T> | void>) {
  return async (raw: unknown): Promise<ActionResult<T>> => {
    const parsed = schema.safeParse(raw instanceof FormData ? Object.fromEntries(raw) : raw);
    if (!parsed.success) {
      const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
      return { ok: false, error: Object.values(fieldErrors).flat()[0] ?? 'Check the highlighted fields.', fieldErrors };
    }
    const ctx = await requireContext({ onboarding: true });
    try {
      return (await run(parsed.data, ctx)) ?? { ok: true };
    } catch (e) {
      if (e instanceof UserFacingError) return { ok: false, error: e.message };
      if (e && typeof e === 'object' && 'digest' in e) throw e; // let Next.js redirects and not-found through
      console.error('[action]', e);
      return { ok: false, error: 'Something went wrong on our side. Try again.' };
    }
  };
}
