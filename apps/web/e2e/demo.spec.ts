import { expect, test } from '@playwright/test';

test('the demo opens with sample data and the plan can raise calories', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 30_000 });
  await expect(page.getByText('You are in the demo')).toBeVisible();

  const review = page.getByRole('region', { name: 'Your plan review' });
  await expect(review.getByRole('article')).toHaveCount(2); // the rest is folded away
  await review.getByRole('button', { name: /Show \d+ more/ }).click();
  await expect(review.getByRole('heading', { name: /under the plan/ })).toBeVisible(); // the lean-bulk 3-week check
  await expect(review.getByRole('heading', { name: /ready for more weight/ })).toBeVisible();
  await expect(review.getByRole('heading', { name: /Shoulder-to-hip ratio up/ })).toContainText('1.36');
  await expect(review.getByText(/since \d{1,2} [A-Z][a-z]{2}/).first()).toBeVisible(); // readable dates

  await review.getByRole('button', { name: 'Raise target by 150 kcal' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Raised the calorie target to 2950' })).toBeVisible();
  await expect(review.getByRole('heading', { name: /under the plan/ })).toBeHidden(); // handled, so it leaves the list
  await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();

  // the change is recorded in the plan history
  await page.getByRole('link', { name: 'Settings' }).first().click();
  await page.locator('summary', { hasText: 'Plan changes' }).click();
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
