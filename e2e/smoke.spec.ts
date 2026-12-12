import { expect, test } from '@playwright/test';

const pad = (value: number) => String(value).padStart(2, '0');

const todayIso = () => {
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const title = (page: import('@playwright/test').Page) =>
  page.getByLabel('Title', { exact: true });

test.describe('Planner smoke', () => {
  test('main scenario: create a task, keep it after reload, mark it done', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('./');
    await expect(page.getByText('The Planner Book')).toBeVisible();
    await expect(page.getByText('Nothing for this day.')).toBeVisible();

    await page.getByRole('button', { name: 'Add task' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await title(page).fill('Dentist');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    const cell = page.locator(`[data-day="${todayIso()}"]`);
    await expect(cell).toHaveAttribute('aria-label', /1 item/);
    await expect(page.getByText('Dentist').first()).toBeVisible();

    await page.reload();
    await expect(cell).toHaveAttribute('aria-label', /1 item/);
    await expect(page.getByText('Dentist').first()).toBeVisible();

    await page.getByRole('checkbox', { name: /Mark "Dentist" as done/ }).click();
    await expect(page.getByRole('checkbox', { name: /Unmark "Dentist" as done/ })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('checkbox', { name: /Unmark "Dentist" as done/ })).toBeVisible();

    const stored = await page.evaluate(() => window.localStorage.getItem('cute-planner:v1'));
    expect(stored).toContain('"version":1');
    expect(stored).toContain('"title":"Dentist"');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await page.screenshot({ path: 'test-results/smoke-main.png', fullPage: true });
    expect(pageErrors).toEqual([]);
  });

  test('error case: an empty title blocks saving', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Add task' }).click();
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(page.getByText('Add a title.')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeVisible();

    const stored = await page.evaluate(() => window.localStorage.getItem('cute-planner:v1'));
    const tasks = stored ? (JSON.parse(stored) as { tasks: unknown[] }).tasks : [];
    expect(tasks).toHaveLength(0);
  });

  test('multi-day task gets steps and a progress counter', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Add task' }).click();
    await title(page).fill('Birthday prep');
    await page.getByRole('radio', { name: 'Multi-day' }).click();
    await page
      .getByLabel('Steps, one per line')
      .fill('Book venue\nSend invites');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    await expect(page.getByText('0/2')).toBeVisible();
    await page.getByRole('checkbox', { name: /Mark "Book venue" as done/ }).click();
    await expect(page.getByText('1/2')).toBeVisible();
  });
});
