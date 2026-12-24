import { expect, test, type Page } from '@playwright/test';

/** Photos below the fold load lazily: scroll through the page and wait for every image. */
async function loadAllImages(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
}

/** Regenerates the README screenshots: SCREENSHOTS=1 npx playwright test screenshots */
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to regenerate screenshots');

test('capture key screens', async ({ page }, info) => {
  const dir = `../../docs/screenshots/${info.project.name}`;
  await page.goto('/');
  await loadAllImages(page);
  await page.screenshot({ path: `${dir}/landing.jpg`, fullPage: true, type: 'jpeg', quality: 75 });
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page.getByText('You are in the demo')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${dir}/today.png`, fullPage: true });
  for (const [path, heading, file] of [
    ['/plan', 'Three phases', 'plan'],
    ['/plan/eat', 'A day of eating', 'plan-eat'],
    ['/progress', 'What changed', 'progress'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await page.screenshot({ path: `${dir}/${file}.png`, fullPage: true });
  }
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Your goal' })).toBeVisible();
  await page.screenshot({ path: `${dir}/settings.png`, fullPage: true });
  await page.goto('/login');
  await page.screenshot({ path: `${dir}/login.png` });
});
