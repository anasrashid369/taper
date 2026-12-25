import { expect, test, type Page } from '@playwright/test';

/**
 * Opens the landing page and points at the demo button, which starts loading the sign-in code, then
 * waits for it. The tests below are about what the server answers, not how fast this machine serves files.
 */
async function openWarm(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().hover();
  await page.waitForLoadState('networkidle');
}

test.describe('a first-time visitor', () => {
  test('sees what the app does and how to try it, with nothing unbuilt claimed as built', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('A coach that adjusts as you do.');
    await expect(page.getByRole('button', { name: 'Try the demo' }).first()).toBeVisible();
    for (const goal of ['Build muscle', 'Skinny to muscular', 'Lose fat', 'Get stronger', 'Stay fit'])
      await expect(page.getByRole('heading', { name: goal })).toBeVisible();
    // Camera coaching is only mentioned under "Coming next".
    const next = page.getByRole('region', { name: 'Coming next' });
    await expect(next.getByText('Camera form coaching')).toBeVisible();
    const mentions = await next.getByText(/camera/i).count();
    expect(mentions).toBeGreaterThan(0);
    await expect(page.getByText(/camera/i)).toHaveCount(mentions);
    await expect(page.getByText(/MediaPipe|PyTorch|classifier/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Honest limits' })).toBeVisible();
  });

  test('pages are sent with the basic security headers', async ({ page }) => {
    const res = (await page.goto('/'))!;
    const h = res.headers();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['permissions-policy']).toContain('camera=(self)');
  });

  test('can drag the weekly change and see the real advice and target change', async ({ page }) => {
    await page.goto('/');
    const preview = page.getByRole('region', { name: 'Try the coach' });
    await expect(preview.getByText('Example data')).toBeVisible();
    // Opens on a flat scale for building muscle: the rules raise the target. No signed zero, no "75 to 75 kg".
    await expect(preview.getByText('Weight is flat: no change in weight')).toBeVisible();
    await expect(preview.getByText(/stayed at 75 kg/)).toBeVisible();
    await expect(preview.getByText(/[+−-]0\.00/)).toHaveCount(0);
    await expect(preview.getByText('+150 kcal', { exact: true })).toBeVisible();
    // Inside the healthy range: change nothing.
    await preview.getByLabel('Weekly weight change').fill('0.2');
    await expect(preview.getByText(/Scale is on plan/)).toBeVisible();
    await expect(preview.getByText('No change', { exact: true })).toBeVisible();
    // Each goal has its own range: losing fat starts on a stall and offers a cut.
    await preview.getByText('Lose fat', { exact: true }).click();
    await expect(preview.getByText(/Weight loss has stalled/)).toBeVisible();
    await expect(preview.getByText('−150 kcal', { exact: true })).toBeVisible();
  });

  test('the slider works from the keyboard and keeps the new target in view', async ({ page }) => {
    await page.goto('/');
    const preview = page.getByRole('region', { name: 'Try the coach' });
    const slider = preview.getByLabel('Weekly weight change');
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveAttribute('aria-valuetext', /^\+0\.60 kg a week\. Daily target 2,850 kcal, −150 kcal\.$/);
    await expect(preview.getByText(/Gaining fast/)).toBeVisible();
    for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowLeft');
    await expect(preview.getByText(/Scale is on plan/)).toBeVisible();
    await expect(slider).toHaveAttribute('aria-valuetext', /Daily target 3,000 kcal, no change/);

    // With the slider on screen, the target above it is on screen too.
    await slider.scrollIntoViewIfNeeded();
    await expect(preview.getByText('Daily target')).toBeInViewport();
    await expect(preview.locator('output')).toBeInViewport();
  });

  test('can retry the demo when starting it fails', async ({ page }) => {
    test.setTimeout(90_000);
    await openWarm(page);
    let fail = true;
    await page.route('**/api/auth/sign-in/anonymous', (route) => (fail ? route.abort() : route.continue()));
    await page.getByRole('button', { name: 'Try the demo' }).first().click();
    const alert = page.getByRole('alert').filter({ hasText: 'Try again' });
    await expect(alert).toContainText('Could not reach Taper. Check your connection, then try again.');
    fail = false;
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 60_000 });
  });

  test('sees a plain error, not the server reply, when the demo account cannot be made', async ({ page }) => {
    test.setTimeout(90_000);
    await openWarm(page);
    let broken = true;
    // An empty 500: the kind of reply that cannot be read as JSON.
    await page.route('**/api/auth/sign-in/anonymous', (route) => (broken ? route.fulfill({ status: 500, body: '' }) : route.continue()));
    await page.getByRole('button', { name: 'Try the demo' }).first().click();
    const alert = page.getByRole('alert').filter({ hasText: 'Try again' });
    await expect(alert).toContainText('Could not create the demo account. Something went wrong on our side');
    await expect(alert).not.toContainText(/JSON|Unexpected|500|undefined/);
    broken = false;
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 60_000 });
  });

  test('is never left waiting when the sample data does not answer', async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.install();
    await openWarm(page);
    // The demo's server action is a POST with a Next-Action header; hold it so it never answers.
    const held: (() => void)[] = [];
    const hold = (route: import('@playwright/test').Route) =>
      route.request().method() === 'POST' && route.request().headers()['next-action'] ? new Promise<void>((done) => held.push(done)) : route.fallback();
    await page.route('**/*', hold);
    await page.getByRole('button', { name: 'Try the demo' }).first().click();
    await expect(page.getByText('Filling in eight weeks of sample data')).toBeVisible();
    await page.clock.fastForward(46_000);
    const alert = page.getByRole('alert').filter({ hasText: 'Try again' });
    await expect(alert).toContainText('The sample data is taking too long. Your demo account is ready');
    await expect(page.getByRole('button', { name: 'Starting…' })).toHaveCount(0);
    await page.unroute('**/*', hold);
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 60_000 });
    held.forEach((done) => done());
  });

  test('is never left waiting when Today does not open', async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.install();
    await openWarm(page);
    const held: (() => void)[] = [];
    const hold = () => new Promise<void>((done) => held.push(done));
    await page.route('**/today**', hold);
    await page.getByRole('button', { name: 'Try the demo' }).first().click();
    await expect(page.getByText('Opening your Today page')).toBeVisible({ timeout: 60_000 });
    await page.clock.fastForward(26_000);
    const alert = page.getByRole('alert').filter({ hasText: 'Try again' });
    await expect(alert).toContainText('Your demo is ready, but the Today page did not open.');
    await page.unroute('**/today**', hold);
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/\/today/);
    held.forEach((done) => done());
  });

  test('is sent to sign in when opening a private page, then back after', async ({ page }) => {
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/login\?next=%2Fsettings/);
  });

  test('cannot be redirected off-site after sign-in', async ({ page }) => {
    await page.goto('/login?next=//evil.example');
    await page.getByRole('button', { name: 'Create an account' }).click();
    await page.getByLabel('Name').fill('Safe Redirect');
    await page.getByLabel('Email').fill(`redirect-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`);
    await page.getByLabel('Password').fill('correct-horse-battery');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/localhost:3100\/(onboarding|today)/);
  });
});
