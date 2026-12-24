import { readdirSync, rmSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Each run gets a throwaway database. Clear out the ones earlier runs left behind, but only in the
// main process: test workers load this file too, and must not delete the database the server is using.
if (process.env.TEST_WORKER_INDEX === undefined) {
  try {
    for (const d of readdirSync('.data')) if (d.startsWith('e2e-')) rmSync(`.data/${d}`, { recursive: true, force: true });
  } catch {
    // no .data folder yet
  }
}

const PORT = 3100;
const ci = !!process.env.CI;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // One embedded database serves the whole run, so keep parallelism modest.
  workers: 3,
  expect: { timeout: 15_000 },
  retries: ci ? 2 : 0,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...(ci ? {} : { channel: 'chrome' }) } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...(ci ? {} : { channel: 'chrome' }) } },
  ],
  webServer: {
    // A throwaway database per run, so tests never touch your dev data.
    command: `npx next start -p ${PORT}`,
    // Wait for the database, not just the server: the landing page is static and answers long before
    // the embedded database has opened, and demos started in that window could stall.
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { AUTH_RATE_LIMIT: 'off', PGLITE_DIR: `.data/e2e-${Date.now()}`, BETTER_AUTH_URL: `http://localhost:${PORT}`, BETTER_AUTH_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e' },
  },
});
