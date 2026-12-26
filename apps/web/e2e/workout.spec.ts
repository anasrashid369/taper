import { expect, test, type Page } from '@playwright/test';

// Each test opens its own demo (eight weeks of sample data, none of it today) and makes several round trips.
test.describe.configure({ timeout: 180_000 });

async function openDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 45_000 });
}

const BENCH = 'Flat barbell bench press';
const bench = (page: Page) => page.getByRole('region', { name: BENCH });

test('log sets, finish, and the strength marker and Today pick it up', async ({ page }) => {
  await openDemo(page);
  // Upper 1 has the bench press on any weekday; the demo has never pressed 55 kg.
  await page.goto('/train?day=u1');
  await expect(page.getByRole('heading', { level: 1, name: 'Upper 1' })).toBeVisible();
  await expect(page.getByText('Not started')).toBeVisible();
  await expect(bench(page).getByText(/Last time: 35 kg × 8, 8, 8/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finish workout' })).toBeDisabled();

  // An empty first save says what is missing and starts nothing.
  await bench(page).getByLabel('Set 1 reps').fill('');
  await bench(page).getByRole('button', { name: 'Save sets' }).click();
  await expect(bench(page).getByRole('status')).toHaveText('Enter the reps for at least one set.');

  await bench(page).getByLabel('Set 1 weight, kg').fill('55');
  await bench(page).getByLabel('Set 1 reps').fill('5');
  await bench(page).getByRole('button', { name: 'Save sets' }).click();
  await expect(bench(page).getByRole('status')).toHaveText('Saved 1 set of flat barbell bench press.');
  await expect(page.getByText('In progress · 1 set saved')).toBeVisible();

  // Saved sets survive a reload.
  await page.reload();
  await expect(bench(page).getByLabel('Set 1 weight, kg')).toHaveValue('55');
  await expect(bench(page).getByLabel('Set 1 reps')).toHaveValue('5');

  // Not finished yet, so the marker does not count it.
  await page.goto('/plan');
  const marker = page.getByRole('listitem').filter({ hasText: 'Bench press 55 kg for 5' });
  await expect(marker).toContainText('not yet');

  await page.goto('/train?day=u1');
  await page.getByRole('button', { name: 'Finish workout' }).click();
  await expect(page.getByRole('heading', { name: 'Workout finished' })).toBeVisible();
  await expect(page.getByText(/Finished at \d\d:\d\d · 1 set/)).toBeVisible();

  await page.goto('/plan');
  await expect(marker).toContainText('reached');
  await expect(marker).not.toContainText('not yet');

  await page.goto('/today');
  await expect(page.getByText('Finished: 1 set logged.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'See the workout' })).toHaveAttribute('href', /\/train/);
});

test('a rest day offers every training day, and an unknown day falls back', async ({ page }) => {
  await openDemo(page);
  await page.goto('/train?day=nope');
  // Either today's planned session or, on a rest day, the list of days to pick from.
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toBeVisible();
  if ((await h1.innerText()) === 'Rest day') {
    for (const day of ['Upper 1', 'Lower 1', 'Upper 2', 'Lower 2']) await expect(page.getByRole('link', { name: day })).toBeVisible();
  } else {
    await expect(page.getByText('Log a different day')).toBeVisible();
  }
});

test('the experimental camera counter is off unless switched on', async ({ page }) => {
  await openDemo(page);
  // Lower 1 has the goblet squat, the one phase 1 lift the counter knows. By default CAMERA_COACH is not
  // set, as in the public deployment, so the button must not be there. With CAMERA_E2E=1 and
  // CAMERA_COACH=on it must be.
  await page.goto('/train?day=l1');
  await expect(page.getByRole('region', { name: 'Goblet squat' })).toBeVisible();
  const button = page.getByRole('button', { name: /Count with camera/ });
  if (process.env.CAMERA_E2E) await expect(button).toBeVisible();
  else await expect(button).toHaveCount(0);
});
