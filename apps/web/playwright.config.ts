import { defineConfig, devices } from '@playwright/test';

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
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { AUTH_RATE_LIMIT: 'off', PGLITE_DIR: `.data/e2e-${Date.now()}`, BETTER_AUTH_URL: `http://localhost:${PORT}`, BETTER_AUTH_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e' },
  },
});
