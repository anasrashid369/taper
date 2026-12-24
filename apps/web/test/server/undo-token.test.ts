import { describe, expect, it } from 'vitest';
import { openUndo, sealUndo, UNDO_TTL_MS } from '@/server/undo-token';
import type { UndoRecord } from '@/server/services/plan-service';

const SECRET = 'test-secret-test-secret-test-secret-00';
const NOW = 1_800_000_000_000;
const record: UndoRecord = {
  userId: 'u1',
  before: { kcal: 2800, carbs: 400, deload: null, snoozed: {}, programOverride: null },
  logId: 'log-1',
  guard: { before: 'fp-before', after: 'fp-after' },
};

describe('undo token', () => {
  it('round-trips the record', () => {
    expect(openUndo(sealUndo(record, NOW, SECRET), 'u1', NOW + 1000, SECRET)).toEqual({ ok: true, record });
  });

  it('rejects a changed body', () => {
    const [, sig] = sealUndo(record, NOW, SECRET).split('.');
    const forged = Buffer.from(JSON.stringify({ r: { ...record, before: { ...record.before, kcal: 9000 } }, exp: NOW + UNDO_TTL_MS })).toString('base64url');
    expect(openUndo(`${forged}.${sig}`, 'u1', NOW, SECRET)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects another key, another user and garbage', () => {
    const token = sealUndo(record, NOW, SECRET);
    expect(openUndo(token, 'u1', NOW, 'another-secret-another-secret-another').ok).toBe(false);
    expect(openUndo(token, 'u2', NOW, SECRET)).toEqual({ ok: false, reason: 'invalid' });
    expect(openUndo('not-a-token', 'u1', NOW, SECRET).ok).toBe(false);
    expect(openUndo(`${token}.x`, 'u1', NOW, SECRET).ok).toBe(false);
  });

  it('expires after ten minutes', () => {
    const token = sealUndo(record, NOW, SECRET);
    expect(openUndo(token, 'u1', NOW + UNDO_TTL_MS - 1, SECRET).ok).toBe(true);
    expect(openUndo(token, 'u1', NOW + UNDO_TTL_MS, SECRET)).toEqual({ ok: false, reason: 'expired' });
  });
});
