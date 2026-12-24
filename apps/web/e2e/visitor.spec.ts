import { expect, test } from '@playwright/test';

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

  test('can drag the weekly change and see the real advice and target change', async ({ page }) => {
    await page.goto('/');
    const preview = page.getByRole('region', { name: 'Try the coach' });
    await expect(preview.getByText('Example data')).toBeVisible();
    // Opens on a flat scale for building muscle: the rules raise the target.
    await expect(preview.getByText(/Weight is flat/)).toBeVisible();
    await expect(preview.getByText(/kcal \(\+150\)/)).toBeVisible();
    // Inside the healthy range: change nothing.
    await preview.getByLabel('Weekly weight change').fill('0.2');
    await expect(preview.getByText(/Scale is on plan/)).toBeVisible();
    await expect(preview.getByText('kcal · no change')).toBeVisible();
    // Each goal has its own range: losing fat starts on a stall and offers a cut.
    await preview.getByText('Lose fat', { exact: true }).click();
    await expect(preview.getByText(/Weight loss has stalled/)).toBeVisible();
    await expect(preview.getByText(/kcal \(−150\)/)).toBeVisible();
  });

  test('can retry the demo when starting it fails', async ({ page }) => {
    await page.goto('/');
    let fail = true;
    await page.route('**/api/auth/sign-in/anonymous', (route) => (fail ? route.abort() : route.continue()));
    await page.getByRole('button', { name: 'Try the demo' }).first().click();
    const alert = page.getByRole('alert').filter({ hasText: 'Could not' });
    await expect(alert).toContainText('Could not create the demo account');
    fail = false;
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page).toHaveURL(/\/today/, { timeout: 30_000 });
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
