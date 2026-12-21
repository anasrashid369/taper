import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@/server/db/connect';
import * as t from '@/server/db/schema';
import { drizzleRepositories } from '@/server/repositories/drizzle';

/** A fresh in-memory Postgres with migrations applied (about 1 s: share it per file). */
export async function freshDb(userId = 'u1') {
  const db: Database = await createDatabase(undefined, { memory: true });
  await newUser(db, userId);
  return { db, repos: drizzleRepositories(db), userId };
}

/** A new user in an existing database: isolates tests without paying for migrations again. */
export async function newUser(db: Database, id: string = randomUUID()) {
  await db.insert(t.user).values({ id, name: 'Test Lifter', email: `${id}@example.com` });
  return id;
}
