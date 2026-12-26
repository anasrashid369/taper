import { expect, test } from '@playwright/test';

// Opens the demo and walks several pages; with three browsers sharing one server, the default 30 s is too tight.
test.describe.configure({ timeout: 90_000 });

test('the demo opens with sample data and the plan can raise calories', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 30_000 });
  await expect(page.getByText('You are in the demo')).toBeVisible();

  const review = page.getByRole('region', { name: 'Your plan review' });
  const items = review.locator(':scope > ol > li');
  // the count in the heading is the number of suggestions on screen
  const count = Number((await page.getByRole('heading', { level: 1 }).innerText()).match(/(\d+) things? to act on/)![1]);
  await expect(items).toHaveCount(count);
  expect(count).toBeGreaterThan(1);
  await expect(review.getByRole('heading', { name: /Not gaining \(−0\.01 kg a week\): under the plan/ })).toBeVisible(); // the lean-bulk 3-week check
  await expect(review.getByRole('heading', { name: /ready for more weight/ })).toBeVisible();
  await expect(review.getByRole('figure').first()).toContainText("The plan's range for today");

  // things that are going well fold into one row
  await review.getByRole('button', { name: /checks? on track/ }).click();
  await expect(review.getByText(/Shoulder-to-hip ratio up/)).toContainText('1.36');
  await expect(review.getByText(/since \d{1,2} [A-Z][a-z]{2}/).first()).toBeVisible(); // readable dates

  // nothing on Today links to a screen that is not built. The camera lab is linked only when it is
  // switched on (CAMERA_E2E=1 with CAMERA_COACH=on); in the public deployment it is off and not linked.
  await expect(page.locator('a[href^="/coach"]')).toHaveCount(0);
  // (when on, it sits inside a collapsed suggestion until the row is opened, so check it exists)
  if (process.env.CAMERA_E2E) await expect(page.locator('a[href^="/camera"]')).not.toHaveCount(0);
  else await expect(page.locator('a[href^="/camera"]')).toHaveCount(0);

  await review.getByRole('button', { name: 'Raise target by 150 kcal' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal, to 2,950 kcal.' })).toBeVisible();
  await expect(review.getByRole('heading', { name: /under the plan/ })).toBeHidden(); // handled, so it leaves the list
  await expect(items).toHaveCount(count - 1);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`${count - 1} thing`);
  await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();

  // the change is recorded in the plan history
  await page.getByRole('link', { name: 'Settings' }).first().click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Raised the calorie target to 2950 kcal.' })).toBeVisible();
});

test('trying the demo again goes back to the same demo instead of failing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 30_000 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByText('You are in the demo')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: /cannot sign in/i })).toHaveCount(0);
});
