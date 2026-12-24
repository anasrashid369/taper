import { expect, test, type Page } from '@playwright/test';
import { targetsFor } from '@taper/core';

// Full sign-up flows: several pages and server round trips each, so allow more than the default on slow machines.
test.describe.configure({ timeout: 60_000 });

async function signUp(page: Page, name: string) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(`lifter-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`);
  await page.getByLabel('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/onboarding/);
}

async function aboutYou(page: Page, b: { sex: 'Male' | 'Female'; age: number; height: number; weight: number }) {
  await page.getByRole('radio', { name: b.sex, exact: true }).check();
  await page.getByLabel('Age').fill(String(b.age));
  await page.getByLabel('Height (cm)').fill(String(b.height));
  await page.getByLabel('Weight (kg)').fill(String(b.weight));
  await page.getByRole('button', { name: 'Next' }).click();
}

test('a new lifter signs up, sets up a plan in three steps and logs a weigh-in', async ({ page }) => {
  await signUp(page, 'Asad Test');

  // Step 1: the goal. Next refuses to move on without one.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'What are you training for?' })).toBeVisible();
  await page.getByRole('radio', { name: /Build muscle/ }).check();
  await page.getByRole('button', { name: 'Next' }).click();

  // Step 2: body stats, then step 3 shows the targets they produce.
  await aboutYou(page, { sex: 'Male', age: 21, height: 184, weight: 59 });
  await expect(page.getByText('2,850 kcal')).toBeVisible();
  await expect(page.getByText(/118 g protein/)).toBeVisible();

  // A BMI of 17.4 on a gaining goal: the app suggests the skinny-to-muscular track.
  await expect(page.getByText('Your BMI is 17.4')).toBeVisible();
  await page.getByRole('button', { name: 'Use this track instead' }).click();
  await expect(page.getByText(/130 g protein/)).toBeVisible();
  await expect(page.getByText('Your BMI is 17.4')).toBeHidden();
  await page.getByRole('button', { name: 'Build my plan' }).click();

  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hi Asad.');
  await expect(page.getByText(/^Next meal, \d\d:\d\d/)).toBeVisible();

  // On a phone the log form is in a sheet behind the Log button; on wider screens it is on the page.
  const sheetButton = page.locator('button[aria-haspopup="dialog"]', { hasText: 'Log' });
  const phone = await sheetButton.isVisible();
  if (phone) await sheetButton.click();
  const form = phone ? page.getByRole('dialog', { name: 'Log for today' }) : page.getByRole('region', { name: 'Log for today' });
  const weight = form.getByLabel('Morning weight');
  await expect(weight).toHaveValue('59'); // onboarding logged today's weight
  await weight.fill('590');
  await form.getByRole('button', { name: 'Log', exact: true }).first().click();
  await expect(form.getByText('That looks too high. Enter kg.')).toBeVisible();

  await weight.fill('59.3');
  await form.getByRole('button', { name: 'Log', exact: true }).first().click();
  await expect(form.getByText('Logged 59.3 kg for today.')).toBeVisible();

  // Progress starts empty, with one honest next step each.
  await page.goto('/progress');
  await expect(page.getByText('One weigh-in so far')).toBeVisible();
  await expect(page.getByText("Today's weight is in.")).toBeVisible();
  await expect(page.getByText('No tape checks yet')).toBeVisible();
  await page.getByRole('button', { name: 'Add a tape check' }).click();
  await expect(page.getByRole('dialog', { name: 'Add a tape check' }).getByLabel('Waist')).toBeVisible();
});

test('someone losing fat gets a deficit, and can switch goal later', async ({ page }) => {
  const body = { sex: 'female', age: 38, heightCm: 165, weightKg: 82 } as const;
  const cut = targetsFor('fat-loss', body);
  const fit = targetsFor('fitness', body);
  await signUp(page, 'Sara Test');
  await page.getByRole('radio', { name: /Lose fat/ }).check();
  await page.getByRole('button', { name: 'Next' }).click();
  await aboutYou(page, { sex: 'Female', age: body.age, height: body.heightCm, weight: body.weightKg });
  await expect(page.getByText(`${cut.kcal.toLocaleString('en-US')} kcal`)).toBeVisible();
  await expect(page.getByText('450 kcal under what you burn')).toBeVisible();
  // Going back keeps what was entered.
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Weight (kg)')).toHaveValue('82');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Build my plan' }).click();
  await expect(page.getByRole('heading', { name: new RegExp(`of ${cut.kcal.toLocaleString('en-US')} kcal`) })).toBeVisible();

  await page.getByRole('link', { name: 'Settings' }).first().click();
  await page.getByRole('radio', { name: 'Stay fit' }).check();
  await page.getByRole('button', { name: 'Change goal' }).click();
  await expect(page.getByText('Goal set to Stay fit.')).toBeVisible();
  await expect(page.getByLabel('Calories (kcal)')).toHaveValue(String(fit.kcal));
});

test('wrong password shows a clear error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('form').getByRole('alert')).toContainText(/invalid/i);
});

test('a dropped connection while building the plan keeps every answer', async ({ page }) => {
  await signUp(page, 'Offline Test');
  await page.getByRole('radio', { name: /Lose fat/ }).check();
  await page.getByRole('button', { name: 'Next' }).click();
  await aboutYou(page, { sex: 'Female', age: 33, height: 168, weight: 70 });
  // The plan is built by a server action: a POST with a Next-Action header. Drop it once.
  let drop = true;
  await page.route('**/*', (route) =>
    drop && route.request().method() === 'POST' && route.request().headers()['next-action'] ? ((drop = false), route.abort()) : route.fallback(),
  );
  await page.getByRole('button', { name: 'Build my plan' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not reach Taper' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Weight (kg)')).toHaveValue('70');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Build my plan' }).click();
  await expect(page).toHaveURL(/\/today/);
});
