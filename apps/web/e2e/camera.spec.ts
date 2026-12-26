import { expect, test } from '@playwright/test';

// CAMERA_COACH is not set in tests, which is how the public deployment runs: the camera lab must not exist.
test('the camera lab answers 404 unless the camera flag is on', async ({ page }) => {
  const res = await page.goto('/camera');
  expect(res?.status()).toBe(404);
  await expect(page).not.toHaveTitle(/Camera lab/);
  await expect(page.getByRole('heading', { name: 'Camera lab' })).toHaveCount(0);
});
