import { expect, test } from '@playwright/test';

const pad = (value: number) => String(value).padStart(2, '0');

const todayIso = () => {
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const title = (page: import('@playwright/test').Page) =>
  page.getByLabel('Title', { exact: true });

async function createDeadline(
  page: import('@playwright/test').Page,
  taskTitle: string,
  time?: string,
) {
  await page.getByRole('button', { name: 'Add task' }).click();
  await title(page).fill(taskTitle);
  if (time) await page.getByLabel('Time (optional)').fill(time);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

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
    await page.getByLabel('Time (optional)').fill('09:00');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    const cell = page.locator(`[data-day="${todayIso()}"]`);
    await expect(cell).toHaveAttribute('aria-label', /1 item/);
    await expect(cell).toHaveAttribute('aria-label', /light day/);
    await expect(page.getByText('Dentist').first()).toBeVisible();
    await expect(page.getByText('09:00')).toBeVisible();
    await expect(page.getByText(/Light day · 1 item · 1 timed/)).toBeVisible();

    await page.reload();
    await expect(cell).toHaveAttribute('aria-label', /1 item/);
    await expect(page.getByText('Dentist').first()).toBeVisible();
    await expect(page.getByText('09:00')).toBeVisible();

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

  test('day load grows from busy to heavy without overflowing 320px', async ({ page }) => {
    await page.goto('./');
    for (const taskTitle of ['One', 'Two', 'Three']) {
      await createDeadline(page, taskTitle);
    }
    await expect(page.getByText(/Busy day · 3 items/)).toBeVisible();
    await expect(page.locator('.cell__load .load-pip--on')).toHaveCount(2);
    const cell = page.locator(`[data-day="${todayIso()}"]`);
    await expect(cell).toHaveAttribute('aria-label', /busy day/);

    for (const taskTitle of ['Four', 'Five', 'Six']) {
      await createDeadline(page, taskTitle);
    }
    await expect(page.getByText(/Heavy day · 6 items/)).toBeVisible();
    await expect(page.locator('.cell__load .load-pip--on')).toHaveCount(3);
    await expect(cell.locator('.cell__more')).toHaveText('+4');

    await page.screenshot({ path: 'test-results/idz2-390-load.png', fullPage: true });

    await page.setViewportSize({ width: 320, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'test-results/idz2-320-load.png', fullPage: true });
  });
});
