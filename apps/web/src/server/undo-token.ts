import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './env';
import type { UndoRecord } from './services/plan-service';

/** How long an Undo stays available after a change. */
export const UNDO_TTL_MS = 10 * 60 * 1000;

const keyFor = (secret: string) => createHmac('sha256', secret).update('taper-undo-v1').digest();

/**
 * Seals what an Undo needs into a signed token the browser holds. The server keeps nothing,
 * and the signature means a client can only ask to restore a state the server itself recorded.
 */
export function sealUndo(record: UndoRecord, now = Date.now(), secret = env.BETTER_AUTH_SECRET): string {
  const body = Buffer.from(JSON.stringify({ r: record, exp: now + UNDO_TTL_MS })).toString('base64url');
  const sig = createHmac('sha256', keyFor(secret)).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export type OpenedUndo = { ok: true; record: UndoRecord } | { ok: false; reason: 'invalid' | 'expired' };

/** Checks the signature, the expiry and that the token belongs to `userId`. */
export function openUndo(token: string, userId: string, now = Date.now(), secret = env.BETTER_AUTH_SECRET): OpenedUndo {
  const [body, sig, extra] = token.split('.');
  if (!body || !sig || extra !== undefined) return { ok: false, reason: 'invalid' };
  const expected = createHmac('sha256', keyFor(secret)).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: 'invalid' };
  let parsed: { r: UndoRecord; exp: number };
  try {
    parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (parsed.r?.userId !== userId) return { ok: false, reason: 'invalid' };
  if (!(now < parsed.exp)) return { ok: false, reason: 'expired' };
  return { ok: true, record: parsed.r };
}
