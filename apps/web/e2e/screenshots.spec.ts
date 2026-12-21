import { expect, test } from '@playwright/test';

/** Regenerates the README screenshots: SCREENSHOTS=1 npx playwright test screenshots */
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to regenerate screenshots');

test('capture key screens', async ({ page }, info) => {
  const dir = `../../docs/screenshots/${info.project.name}`;
  await page.goto('/');
  await page.screenshot({ path: `${dir}/landing.png`, fullPage: true });
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await expect(page.getByText('You are in the demo')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${dir}/today.png`, fullPage: true });
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Plan changes' })).toBeVisible();
  await page.screenshot({ path: `${dir}/settings.png`, fullPage: true });
  await page.goto('/login');
  await page.screenshot({ path: `${dir}/login.png` });
});
