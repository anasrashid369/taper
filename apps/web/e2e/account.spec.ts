import { expect, test } from '@playwright/test';

test('a new lifter signs up, sets up a plan and logs a weigh-in', async ({ page }) => {
  const email = `lifter-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Asad Test');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByLabel('Height').fill('184');
  await page.getByLabel('Weight this morning').fill('59');
  await expect(page.getByText('2,800 kcal')).toBeVisible(); // live preview
  await page.getByRole('button', { name: 'Build my plan' }).click();

  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hi Asad.');

  const weight = page.getByLabel('Morning weight');
  await weight.fill('590');
  await page.getByRole('button', { name: 'Log' }).first().click();
  await expect(page.getByText('That looks too high. Enter kg.')).toBeVisible();

  await weight.fill('59.3');
  await page.getByRole('button', { name: 'Log' }).first().click();
  await expect(page.getByText('Logged 59.3 kg for today.')).toBeVisible();
});

test('wrong password shows a clear error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText(/invalid/i);
});
