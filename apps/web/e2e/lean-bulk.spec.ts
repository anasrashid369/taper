import { expect, test, type Page } from '@playwright/test';

// Each test opens the demo and walks several pages; with three browsers sharing one server, 30 s is too tight.
test.describe.configure({ timeout: 60_000 });

async function openDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 30_000 });
}

test('the skinny-to-muscular track: plan, eating, the look and the tape', async ({ page, request }) => {
  await openDemo(page);

  // Today points at the next meal and logs the shake in one tap.
  await expect(page.getByText(/^Next meal, \d\d:\d\d/)).toBeVisible();
  await page.getByRole('button', { name: 'Log a shake (560 kcal)' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Logged the shake: 5\d\d kcal/ })).toBeVisible();

  // Overview: where you are, the phases and the markers. One tab at a time.
  await page.getByRole('link', { name: 'Plan', exact: true }).first().click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(/Phase 1 of 3/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Phase 1 strength markers' })).toBeVisible();
  await expect(page.getByText('This plan is the Skinny to muscular track')).toBeHidden(); // the demo is already on it

  // Eating: six meals, the next one marked, and a calendar file for reminders.
  await page.getByRole('link', { name: 'Eating' }).click();
  const day = page.getByRole('region', { name: 'A day of eating' });
  await expect(day.getByRole('listitem')).toHaveCount(6);
  await expect(day.locator('[aria-current="time"]')).toHaveCount(1);
  const href = await page.getByRole('link', { name: 'Add meal reminders to your calendar' }).getAttribute('href');
  const ics = await request.get(href!, { headers: { cookie: (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join('; ') } });
  expect(ics.headers()['content-type']).toContain('text/calendar');
  expect((await ics.text()).match(/BEGIN:VEVENT/g)).toHaveLength(6);

  // The look: sections stay folded until opened.
  await page.getByRole('link', { name: 'The look' }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByText('Never train the neck to failure.')).toBeHidden();
  await page.getByText('Neck training').click();
  await expect(page.getByText('Never train the neck to failure.')).toBeVisible();

  // Progress: the demo's two tape checks compared, and a new one with a typo caught.
  await page.getByRole('link', { name: 'Progress' }).first().click();
  const change = page.getByRole('region', { name: 'What changed' });
  await expect(change.getByRole('row', { name: /Chest/ })).toContainText('+1.5 cm');
  await page.getByLabel('Upper arm').fill('263');
  await page.getByRole('button', { name: 'Save measurements' }).click();
  await expect(page.getByText('Check the number: at most 70 cm.')).toBeVisible();
  await page.getByLabel('Upper arm').fill('26.4');
  await page.getByLabel('Waist').fill('70.6');
  await page.getByRole('button', { name: 'Save measurements' }).click();
  await expect(page.getByText('Saved 2 measurements for today.')).toBeVisible();
  await expect(page.getByRole('heading', { name: "Today's tape check" })).toBeVisible();
});

test('anyone can read the track and switch to it', async ({ page }) => {
  await openDemo(page);
  await page.getByRole('link', { name: 'Settings' }).first().click();
  await page.getByRole('radio', { name: 'Build muscle' }).check();
  await page.getByRole('button', { name: 'Change goal' }).click();
  await expect(page.getByText('Goal set to Build muscle.')).toBeVisible();

  await page.goto('/plan');
  await expect(page.getByText('This plan is the Skinny to muscular track')).toBeVisible();
  await page.getByRole('button', { name: 'Switch to this track' }).click();
  await expect(page.getByText('This plan is the Skinny to muscular track')).toBeHidden();

  // The low-fat preference moves energy from fat to carbs, with the same calories.
  await page.goto('/settings');
  const before = await page.getByLabel('Fat (g)').inputValue();
  await page.getByLabel('Keep meals low in fat').check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(/Fat target is now \d+ g/)).toBeVisible();
  await expect.poll(async () => Number(await page.getByLabel('Fat (g)').inputValue())).toBeLessThan(Number(before));
});
