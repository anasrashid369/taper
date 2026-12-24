import { sql } from 'drizzle-orm';
import { connection } from 'next/server';
import { getDb } from '@/server/db/client';

/**
 * 200 once the database answers. Pages render before then (the landing page is static), so
 * anything that needs a working app, such as the end-to-end suite or a deploy check, waits on this.
 */
export async function GET() {
  await connection(); // never prerender: this must ask the live database
  try {
    await (await getDb()).execute(sql`select 1`);
    return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
