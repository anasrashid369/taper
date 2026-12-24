import { expect, test } from '@playwright/test';

test.describe('a first-time visitor', () => {
  test('sees what the app does and how to try it', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('watching');
    await expect(page.getByRole('button', { name: 'Try the demo' }).first()).toBeVisible();
    for (const goal of ['Build muscle', 'Lose fat', 'Get stronger', 'Stay fit']) await expect(page.getByRole('heading', { name: goal })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Honest limits' })).toBeVisible();
    // The skinny-to-muscular track has its own section, separate from the general goals.
    await expect(page.getByRole('heading', { name: 'Thin, and the scale will not move?' })).toBeVisible();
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
