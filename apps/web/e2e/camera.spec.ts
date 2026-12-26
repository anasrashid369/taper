import { expect, test } from '@playwright/test';

// CAMERA_COACH is not set in tests, which is how the public deployment runs: the camera lab must not exist.
test.describe.configure({ timeout: 120_000 });

test('the camera lab is hidden unless the camera flag is on', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 45_000 });
  await page.goto('/camera');
  await expect(page.getByRole('heading', { name: 'Camera lab' })).toHaveCount(0);
  await expect(page.getByText(/could not be found|not found|404/i).first()).toBeVisible();
});
