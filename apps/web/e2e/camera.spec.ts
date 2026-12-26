import { expect, test, type Page } from '@playwright/test';

/*
 * By default CAMERA_COACH and MEAL_CAMERA are not set, which is how the public deployment runs:
 * the camera lab must not exist and the food page must offer no photo option.
 * With the flags on, run: CAMERA_COACH=on MEAL_CAMERA=on CAMERA_E2E=1 MEAL_TEST_PHOTO=<a food photo>
 * npx playwright test camera (after `npm run camera:setup` and `npm run meal:setup`).
 */
const on = !!process.env.CAMERA_E2E;

async function openDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 45_000 });
}

test.describe('flags off (the public deployment)', () => {
  test.skip(on, 'runs only with the camera flags off');

  test('the camera lab answers 404 unless the camera flag is on', async ({ page }) => {
    const res = await page.goto('/camera');
    expect(res?.status()).toBe(404);
    await expect(page).not.toHaveTitle(/Camera lab/);
    await expect(page.getByRole('heading', { name: 'Camera lab' })).toHaveCount(0);
  });

  test('the food page offers no meal photo option', async ({ page }) => {
    test.setTimeout(120_000);
    await openDemo(page);
    await page.goto('/food');
    await expect(page.getByLabel('Search')).toBeVisible();
    await expect(page.getByRole('button', { name: /guess from a photo/i })).toHaveCount(0);
  });
});

test.describe('flags on (local only)', () => {
  test.skip(!on, 'set CAMERA_E2E=1 with CAMERA_COACH=on and MEAL_CAMERA=on');
  test.describe.configure({ timeout: 240_000 });

  test('the camera lab shows its tools', async ({ page }) => {
    await openDemo(page);
    await page.goto('/camera');
    await expect(page.getByRole('heading', { name: 'Camera lab' })).toBeVisible();
    for (const name of ['Which exercise is this?', 'Live form check', 'Posture photo, side view']) await expect(page.getByRole('heading', { name })).toBeVisible();
  });

  test('meal photo: top 3 guesses, pick a food, reach the serving picker, nothing sent', async ({ page }) => {
    const photo = process.env.MEAL_TEST_PHOTO;
    test.skip(!photo, 'set MEAL_TEST_PHOTO to a food photo outside the repo');
    await openDemo(page);
    await page.goto('/food');
    await page.getByRole('button', { name: /guess from a photo/i }).click();
    const sent: string[] = [];
    // Anything that could carry the photo out: a request with a body, or any method but GET and HEAD.
    page.on('request', (r) => {
      if (!['GET', 'HEAD'].includes(r.method()) || r.postData()) sent.push(`${r.method()} ${r.url()}`);
    });
    await page.getByLabel('Choose a photo').setInputFiles(photo!);
    await expect(page.getByText('Is it one of these?')).toBeVisible({ timeout: 180_000 });
    const guesses = page.getByRole('region', { name: 'Add food' }).getByRole('listitem');
    await expect(guesses).toHaveCount(3);
    expect(sent, 'the photo step must not send anything').toEqual([]);
    await guesses.first().getByRole('button').click();
    await page.getByRole('region', { name: 'Add food' }).getByRole('listitem').first().getByRole('button').click();
    await expect(page.getByRole('button', { name: 'Add' })).toBeVisible();
  });
});
