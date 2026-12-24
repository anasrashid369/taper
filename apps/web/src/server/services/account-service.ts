import { eq } from 'drizzle-orm';
import type { Database } from '../db/connect';
import * as t from '../db/schema';

/** Re-homes every row a demo user created, so signing up never loses data. */
export async function moveUserData(db: Database, fromUserId: string, toUserId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const owned = [t.weightLog, t.measurement, t.dailyLog, t.foodEntry, t.workout, t.formSet, t.postureCheck, t.coachLog] as const;
    for (const table of owned) {
      await tx.update(table).set({ userId: toUserId }).where(eq(table.userId, fromUserId));
    }
    const [demo] = await tx.select().from(t.profile).where(eq(t.profile.userId, fromUserId));
    if (demo) {
      const rest: Partial<typeof demo> = { ...demo };
      delete rest.userId;
      await tx.insert(t.profile).values({ ...rest, userId: toUserId }).onConflictDoUpdate({ target: t.profile.userId, set: rest });
      await tx.delete(t.profile).where(eq(t.profile.userId, fromUserId));
    }
  });
}
