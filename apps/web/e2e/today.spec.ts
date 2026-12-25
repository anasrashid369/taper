import { expect, test, type Page, type Route } from '@playwright/test';

// Each test opens its own demo (eight weeks of sample data) and makes several round trips.
test.describe.configure({ timeout: 90_000 });

async function openDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).first().click();
  await expect(page).toHaveURL(/\/today/, { timeout: 45_000 });
  await expect(page.getByRole('heading', { name: 'Your plan review' })).toBeVisible();
}

const review = (page: Page) => page.getByRole('region', { name: 'Your plan review' });
const items = (page: Page) => review(page).locator(':scope > ol > li');
const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const RAISE = 'Raise target by 150 kcal';
const UNDER = /Not gaining \(−0\.01 kg a week\): under the plan/;

async function actionCount(page: Page) {
  const m = (await h1(page).innerText()).match(/(\d+) things? to act on|Nothing to act on/);
  expect(m, 'the heading states a count').not.toBeNull();
  return m![1] ? Number(m![1]) : 0;
}

/** Fails the next Server Action call on this page, as a dropped connection would. */
async function failNextAction(page: Page) {
  let failed = false;
  const handler = async (route: Route) => {
    if (!failed && route.request().method() === 'POST' && route.request().headers()['next-action']) {
      failed = true;
      return route.abort('failed');
    }
    return route.fallback();
  };
  await page.route('**/today', handler);
  return () => page.unroute('**/today', handler);
}

test.describe('Undo', () => {
  test('puts the plan back, and it stays back after a refresh', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);

    await review(page).getByRole('button', { name: RAISE }).click();
    const toast = page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal, to 2,950 kcal.' });
    await expect(toast).toBeVisible();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();
    await expect(items(page)).toHaveCount(before - 1);

    await toast.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Undone. Your plan is back as it was.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /of 2,800 kcal/ })).toBeVisible();
    await expect(items(page)).toHaveCount(before);
    await expect(review(page).getByRole('heading', { name: UNDER })).toBeVisible(); // the same suggestion is back

    await page.reload();
    await expect(page.getByRole('heading', { name: /of 2,800 kcal/ })).toBeVisible();
    expect(await actionCount(page)).toBe(before);
    await expect(items(page)).toHaveCount(before);
    await expect(review(page).getByRole('button', { name: RAISE })).toBeVisible();

    // and the plan history no longer mentions the change
    await page.goto('/settings');
    await expect(page.getByRole('listitem').filter({ hasText: 'Raised the calorie target to 2950' })).toHaveCount(0);
  });

  test('undoes "Not now" too', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);
    await items(page).first().getByRole('button', { name: 'Not now' }).click();
    const toast = page.getByRole('status').filter({ hasText: 'Hidden for a week.' });
    await expect(items(page)).toHaveCount(before - 1);
    await toast.getByRole('button', { name: 'Undo' }).click();
    await expect(items(page)).toHaveCount(before);
    await expect(review(page).getByRole('heading', { name: UNDER })).toBeVisible();
  });

  test('a double click changes the plan once, and a double click on Undo undoes it once', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);

    await review(page).getByRole('button', { name: RAISE }).dblclick();
    await expect(page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal' })).toBeVisible();
    await expect(items(page)).toHaveCount(before - 1); // the second click did not reach the next suggestion
    await expect(page.getByRole('status').filter({ hasText: 'Hidden for a week.' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Undo' }).dblclick();
    await expect(page.getByRole('status').filter({ hasText: 'Undone' })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: /no longer|could not/i })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('heading', { name: /of 2,800 kcal/ })).toBeVisible();
    expect(await actionCount(page)).toBe(before);
  });

  test('an old Undo never overwrites a newer change made in Settings in another tab', async ({ page, context }) => {
    await openDemo(page);
    await review(page).getByRole('button', { name: RAISE }).click();
    const toast = page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal' });
    await expect(toast).toBeVisible();

    // A field the action never touched: only a check of the whole profile notices this one.
    const settings = await context.newPage();
    await settings.goto('/settings', { waitUntil: 'networkidle' });
    await settings.getByLabel('Protein (g)').fill('150');
    await settings.getByRole('button', { name: 'Save targets' }).click();
    await expect(settings.getByRole('status').filter({ hasText: 'Targets saved.' })).toBeVisible();

    await toast.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Your plan changed after this, so it can no longer be undone.' })).toBeVisible();

    await settings.reload();
    await expect(settings.getByLabel('Protein (g)')).toHaveValue('150');
    await expect(settings.getByLabel('Calories (kcal)')).toHaveValue('2950');
    await page.reload();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();
  });

  test('an old Undo never overwrites a newer change made on Today in another tab', async ({ page, context }) => {
    await openDemo(page);
    await review(page).getByRole('button', { name: RAISE }).click();
    const toast = page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal' });
    await expect(toast).toBeVisible();

    const other = await context.newPage();
    await other.goto('/today');
    const count = await actionCount(other);
    await items(other).first().getByRole('button', { name: 'Not now' }).click();
    await expect(items(other)).toHaveCount(count - 1);

    await toast.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'can no longer be undone' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();
    expect(await actionCount(page)).toBe(count - 1);
  });

  test('a failed save keeps the suggestion and offers to try again', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);
    const restore = await failNextAction(page);

    await review(page).getByRole('button', { name: RAISE }).click();
    const failed = page.getByRole('status').filter({ hasText: 'Could not save.' });
    await expect(failed).toBeVisible();
    await expect(review(page).getByRole('heading', { name: UNDER })).toBeVisible();
    await expect(items(page)).toHaveCount(before);
    expect(await actionCount(page)).toBe(before);
    await expect(page.getByRole('heading', { name: /of 2,800 kcal/ })).toBeVisible();

    await restore();
    await failed.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();
    await expect(failed).toHaveCount(0);
  });

  test('a failed Undo changes nothing and can be tried again', async ({ page }) => {
    await openDemo(page);
    await review(page).getByRole('button', { name: RAISE }).click();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();

    const restore = await failNextAction(page);
    await page.getByRole('button', { name: 'Undo' }).click();
    const failed = page.getByRole('status').filter({ hasText: 'Could not undo.' });
    await expect(failed).toBeVisible();
    await restore();
    await page.reload();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible(); // still applied, nothing half-undone
    await expect(review(page).getByRole('heading', { name: UNDER })).toHaveCount(0);
  });

  test('a failed Undo can be retried from its toast', async ({ page }) => {
    await openDemo(page);
    await review(page).getByRole('button', { name: RAISE }).click();
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();
    const restore = await failNextAction(page);
    await page.getByRole('button', { name: 'Undo' }).click();
    const failed = page.getByRole('status').filter({ hasText: 'Could not undo.' });
    await expect(failed).toBeVisible();
    await restore();
    await failed.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Undone' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /of 2,800 kcal/ })).toBeVisible();
  });
});

test.describe('the count matches the list', () => {
  test('many suggestions', async ({ page }) => {
    await openDemo(page);
    const n = await actionCount(page);
    expect(n).toBeGreaterThan(2);
    await expect(items(page)).toHaveCount(n);
  });

  test('one suggestion', async ({ page }) => {
    await openDemo(page);
    for (let n = await actionCount(page); n > 1; n--) {
      await items(page).first().getByRole('button', { name: 'Not now' }).click();
      await expect(items(page)).toHaveCount(n - 1);
    }
    await expect(h1(page)).toContainText('1 thing to act on.');
    await page.reload();
    await expect(h1(page)).toContainText('1 thing to act on.');
    await expect(items(page)).toHaveCount(1);
  });

  test('no data yet', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Create an account' }).click();
    await page.getByLabel('Name').fill('Sam Test');
    await page.getByLabel('Email').fill(`today-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`);
    await page.getByLabel('Password').fill('correct-horse-battery');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByRole('radio', { name: /Build muscle/ }).check();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('radio', { name: 'Male', exact: true }).check();
    await page.getByLabel('Age').fill('30');
    await page.getByLabel('Height (cm)').fill('178');
    await page.getByLabel('Weight (kg)').fill('76');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Build my plan' }).click();
    await expect(page).toHaveURL(/\/today/);

    await expect(h1(page)).toContainText('Nothing to act on today.');
    await expect(items(page)).toHaveCount(0);
    await expect(review(page).getByText('Nothing to review yet.')).toBeVisible();
  });
});

test.describe('animation is an extra', () => {
  /** Motion's layout features are the only script with this name in it. */
  const FEATURES = 'attemptToResolveRelativeTarget';

  async function interceptFeatures(page: Page, mode: 'hold' | 'fail') {
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    let seen = false;
    let served = false;
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      try {
        const response = await route.fetch();
        const body = await response.text();
        if (!body.includes(FEATURES)) return await route.fulfill({ response, body });
        seen = true;
        if (mode === 'fail') return await route.abort('failed');
        await held;
        await route.fulfill({ response, body });
        served = true;
      } catch {
        // the page closed while a script was in flight: nothing left to serve
      }
    });
    return { release, seen: () => seen, served: () => served };
  }

  test('loading it keeps focus, typed input and open rows', async ({ page }, info) => {
    test.skip(info.project.name === 'phone', 'the inline log form is on wider screens');
    const features = await interceptFeatures(page, 'hold');
    await openDemo(page);
    await expect.poll(features.seen).toBe(true);

    const row = items(page).nth(1).getByRole('button', { expanded: false });
    await row.click();
    await expect(items(page).nth(1).getByRole('button', { expanded: true })).toBeVisible();
    const weight = page.getByRole('region', { name: 'Log for today' }).getByLabel('Morning weight');
    await weight.fill('61.7');
    await expect(weight).toBeFocused();

    features.release();
    await expect.poll(features.served).toBe(true);
    await page.waitForTimeout(500);
    await expect(weight).toBeFocused();
    await expect(weight).toHaveValue('61.7');
    await expect(items(page).nth(1).getByRole('button', { expanded: true })).toBeVisible();
  });

  test('without it, Today still works and the list just reorders', async ({ page }) => {
    const features = await interceptFeatures(page, 'fail');
    await openDemo(page);
    await expect.poll(features.seen).toBe(true);
    const before = await actionCount(page);

    await items(page).nth(1).getByRole('button', { expanded: false }).click();
    await expect(items(page).nth(1).getByRole('button', { expanded: true })).toBeVisible();

    await review(page).getByRole('button', { name: RAISE }).click();
    await expect(items(page)).toHaveCount(before - 1);
    await expect(page.getByRole('heading', { name: /of 2,950 kcal/ })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(items(page)).toHaveCount(before);
    await expect(review(page).getByRole('heading', { name: UNDER })).toBeVisible();
  });
});

test.describe('quick taps', () => {
  test('a second tap on the same spot while saving does not reach the next suggestion', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);
    const box = (await review(page).getByRole('button', { name: RAISE }).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.click(x, y);
    await expect(items(page).first()).toHaveAttribute('aria-busy', 'true'); // still in place, marked as saving
    await expect(items(page).first().getByRole('button', { name: 'Saving…' })).toBeVisible();
    await page.waitForTimeout(250);
    await page.mouse.click(x, y); // a separate tap, not part of a double click

    await expect(page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal' })).toBeVisible();
    await expect(items(page)).toHaveCount(before - 1);
    await page.waitForTimeout(1000);
    await expect(items(page)).toHaveCount(before - 1);
    await expect(page.getByRole('status').filter({ hasText: /Target raised|Hidden for a week/ })).toHaveCount(1);
  });

  test('a saved suggestion still on screen ignores taps until the list updates', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);
    // Hold back the second save. React commits the refreshed list only once every save has finished,
    // so the first suggestion stays on screen, saved, for the whole delay.
    const posts: string[] = [];
    await page.route('**/today', async (route) => {
      if (route.request().method() !== 'POST' || !route.request().headers()['next-action']) return route.fallback();
      posts.push(route.request().postData() ?? '');
      if (posts.length === 2) await new Promise((r) => setTimeout(r, 2500));
      return route.fallback();
    });

    await items(page).nth(1).getByRole('button', { expanded: false }).click();
    await review(page).getByRole('button', { name: RAISE }).click();
    await items(page).nth(1).getByRole('button', { name: 'Not now' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Target raised by 150 kcal' })).toBeVisible(); // the first save is done
    await expect(items(page)).toHaveCount(before); // and its suggestion is still on screen
    // Tap where its "Not now" is, as a finger would: click() would wait for the button to stop being aria-disabled.
    const box = (await items(page).first().getByRole('button', { name: 'Not now' }).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

    await expect(items(page)).toHaveCount(before - 2);
    await page.waitForTimeout(1000);
    expect(posts).toHaveLength(2);
    await expect(page.getByRole('status').filter({ hasText: 'Hidden for a week.' })).toHaveCount(1);
  });

  test('quick taps on different suggestions all count', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);
    await items(page).nth(1).getByRole('button', { expanded: false }).click();
    await items(page).first().getByRole('button', { name: 'Not now' }).click();
    await items(page).nth(1).getByRole('button', { name: 'Not now' }).click();
    await expect(items(page)).toHaveCount(before - 2);
    await expect(page.getByRole('status').filter({ hasText: 'Hidden for a week.' })).toHaveCount(2);
  });

  test('a tap on the same spot right after the list moved counts', async ({ page }) => {
    await openDemo(page);
    const before = await actionCount(page);
    const notNow = () => items(page).first().getByRole('button', { name: 'Not now' });
    await notNow().click();
    await expect(items(page)).toHaveCount(before - 1);
    await notNow().click();
    await expect(items(page)).toHaveCount(before - 2);
  });
});
