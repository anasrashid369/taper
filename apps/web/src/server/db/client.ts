import 'server-only';
import { createDatabase, type Database } from './connect';

/**
 * One database per server process. Uses DATABASE_URL (Neon/Postgres) when set,
 * otherwise an embedded PGlite database in .data/ so the app runs with zero setup.
 */
const g = globalThis as unknown as { __taperDb?: Promise<Database> };

export function getDb(): Promise<Database> {
  g.__taperDb ??= createDatabase(process.env.DATABASE_URL).catch((err: unknown) => {
    g.__taperDb = undefined; // let the next request try again instead of caching the failure
    throw err;
  });
  return g.__taperDb;
}
