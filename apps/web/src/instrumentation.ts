/**
 * Runs once when the server starts, before it takes requests. Without DATABASE_URL the app uses
 * embedded PGlite, whose first open (WebAssembly start-up plus migrations) takes several seconds:
 * pay that here rather than on someone's first sign-up.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.DATABASE_URL) return;
  const { getDb } = await import('./server/db/client');
  const started = Date.now();
  try {
    await getDb();
    console.log(`Embedded database ready in ${Date.now() - started} ms`);
  } catch (err) {
    // Requests will retry and surface the real error; do not stop the server from booting.
    console.error('Embedded database failed to open at start-up', err);
  }
}
