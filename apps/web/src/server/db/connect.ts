import { mkdirSync } from 'node:fs';
import path from 'node:path';
import * as schema from './schema';

export type Database = Awaited<ReturnType<typeof createPglite>>;

const MIGRATIONS = path.join(process.cwd(), 'drizzle');

async function createPglite(dataDir?: string) {
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir); // undefined = in memory (tests)
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db;
}

async function createPostgres(url: string) {
  const { default: postgres } = await import('postgres');
  const { drizzle } = await import('drizzle-orm/postgres-js');
  const client = postgres(url, { prepare: false, max: 5 });
  return drizzle(client, { schema });
}

/** Both drivers share the same query API; the type is unified on the PGlite flavour. */
export async function createDatabase(url?: string, opts: { memory?: boolean } = {}): Promise<Database> {
  if (url) return (await createPostgres(url)) as unknown as Database;
  return createPglite(opts.memory ? undefined : (process.env.PGLITE_DIR ?? path.join(process.cwd(), '.data', 'pglite')));
}
