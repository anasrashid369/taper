import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 180_000 });

async function openDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 45_000 });
}

/** Calories eaten today, from the "N of M kcal" line. */
async function eatenKcal(page: Page) {
  const text = await page.getByText(/^[\d,]+ of [\d,]+ kcal$/).first().innerText();
  return Number(text.split(' of ')[0]!.replace(/,/g, ''));
}

test('search, pick a serving, add it, see it on Today, remove it', async ({ page }) => {
  await openDemo(page);
  await page.getByRole('link', { name: 'Log food' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Food' })).toBeVisible();
  const before = await eatenKcal(page);

  // Urdu names find foods too.
  await page.getByLabel('Search').fill('anda');
  await expect(page.getByRole('button', { name: /Egg, boiled/ })).toBeVisible();

  await page.getByLabel('Search').fill('roti');
  await page.getByRole('button', { name: /^Roti \/ chapati 297 kcal/ }).click();
  const picker = page.getByRole('region', { name: 'Add food' });
  await expect(picker.getByRole('heading', { name: 'Roti / chapati' })).toBeFocused();
  await expect(picker.getByText(/USDA FoodData Central, SR Legacy.*FDC 171844/)).toBeVisible();
  await expect(picker.getByLabel('Serving')).toHaveValue('0'); // 1 piece (68 g)
  await picker.getByLabel('How many').fill('2');
  // 297 kcal and 11.25 g protein per 100 g, times 136 g.
  await expect(picker.getByText('404 kcal · 15 g protein · 136 g')).toBeVisible();

  // Nonsense is refused with a reason, and nothing is saved.
  await picker.getByLabel('How many').fill('0');
  await expect(picker.getByText('Enter how many servings.')).toBeVisible();
  await picker.getByRole('button', { name: 'Add' }).click();
  await expect(picker.getByRole('alert')).toHaveText('Enter how many servings.');

  await picker.getByLabel('How many').fill('2');
  await picker.getByLabel('Meal').selectOption({ label: 'Lunch' });
  await picker.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Added Roti / chapati, 2 × 1 piece (136 g): 404 kcal, 15 g protein.' })).toBeVisible();
  await expect(page.getByLabel('Search')).toBeFocused(); // back to search for the next food

  const lunch = page.getByRole('region', { name: 'Lunch' });
  await expect(lunch.getByRole('listitem').locator('p').first()).toHaveText('Roti / chapati');
  await expect(lunch.getByText('2 × 1 piece · 404 kcal · 15 g protein')).toBeVisible();
  await expect.poll(() => eatenKcal(page)).toBe(before + 404);

  // Today counts it.
  await page.goto('/today');
  await expect.poll(() => eatenKcal(page)).toBe(before + 404);

  // Removing it takes it out of the totals again.
  await page.goto('/food');
  await page.getByRole('region', { name: 'Lunch' }).getByRole('button', { name: 'Remove Roti / chapati' }).click();
  await expect(page.getByRole('region', { name: 'Lunch' })).toHaveCount(0);
  await expect.poll(() => eatenKcal(page)).toBe(before);
});

test('grams instead of a serving', async ({ page }) => {
  await openDemo(page);
  await page.goto('/food');
  await page.getByLabel('Search').fill('chicken breast');
  await page.getByRole('button', { name: /^Chicken breast, roasted, no skin/ }).click();
  const picker = page.getByRole('region', { name: 'Add food' });
  await picker.getByLabel('Serving').selectOption({ label: 'Grams' });
  await expect(picker.getByLabel('Grams')).toHaveValue('100');
  await picker.getByLabel('Grams').fill('150');
  // FDC 2705956: 161 kcal and 30.22 g protein per 100 g.
  await expect(picker.getByText('242 kcal · 45 g protein · 150 g')).toBeVisible();
  await picker.getByLabel('Grams').fill('5000');
  await expect(picker.getByText(/more than 3 kg/)).toBeVisible();
});

test('your own food: checked, kept on error, then added', async ({ page }) => {
  await openDemo(page);
  await page.goto('/food');
  await page.getByText('Not in the list? Add your own food').click();
  await page.getByLabel('Food', { exact: true }).fill('Chicken karahi, half plate');
  await page.getByLabel('Calories (kcal)').fill('50');
  await page.getByLabel('Protein (g)').fill('40');
  await page.getByRole('button', { name: 'Add my food' }).click();
  // 40 g protein alone is 160 kcal, so 50 kcal cannot be right.
  await expect(page.getByText(/add up to about 160 kcal, more than the 50 entered/)).toBeVisible();
  await expect(page.getByLabel('Food', { exact: true })).toHaveValue('Chicken karahi, half plate'); // nothing typed is lost

  await page.getByLabel('Calories (kcal)').fill('480');
  await page.getByLabel('Protein (g)').fill('');
  await page.getByRole('button', { name: 'Add my food' }).click();
  await expect(page.getByText('Enter the protein, 0 if it has none.')).toBeVisible();

  await page.getByLabel('Protein (g)').fill('40');
  await page.getByRole('button', { name: 'Add my food' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Added Chicken karahi, half plate: 480 kcal, 40 g protein.' })).toBeVisible();
  await expect(page.getByText('your values')).toBeVisible();
  await expect(page.getByText('your serving · 480 kcal · 40 g protein')).toBeVisible();
});
