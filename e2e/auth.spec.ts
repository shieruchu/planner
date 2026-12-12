import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const emailA = process.env.E2E_DEMO_A_EMAIL;
const passwordA = process.env.E2E_DEMO_A_PASSWORD;
const emailB = process.env.E2E_DEMO_B_EMAIL;
const passwordB = process.env.E2E_DEMO_B_PASSWORD;
const hasDemoAccounts = Boolean(emailA && passwordA && emailB && passwordB);

const uniqueTitle = () => `E2E ${Date.now()}`;

async function signIn(page: Page, email: string, password: string): Promise<boolean> {
  await page.goto('./');
  const signInButton = page.getByRole('button', { name: 'Sign in', exact: true });
  if ((await signInButton.count()) === 0) return false;
  await signInButton.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Use a reviewer demo account/ }).click();
  await dialog.locator('#auth-email').fill(email);
  await dialog.locator('#auth-password').fill(password);
  await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await expect(page.getByText('Cloud', { exact: true })).toBeVisible();
  return true;
}

async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
}

async function createTask(page: Page, taskTitle: string): Promise<void> {
  await page.getByRole('button', { name: 'Add task' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Title', { exact: true }).fill(taskTitle);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}

test.describe('Cloud auth (reviewer demo accounts)', () => {
  test.skip(!hasDemoAccounts, 'E2E demo credentials are not configured');

  test('demo sign-in persists across reload and the second account does not see it', async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    const signedIn = await signIn(pageA, emailA!, passwordA!);
    test.skip(!signedIn, 'this build has no cloud sign-in');
    const taskTitle = uniqueTitle();
    const saved = pageA.waitForResponse(
      (response) =>
        response.url().includes('/rest/v1/planner_state') &&
        ['POST', 'PATCH'].includes(response.request().method()),
      { timeout: 15_000 },
    );

    await createTask(pageA, taskTitle);
    await saved;
    await pageA.reload();
    await expect(pageA.getByText(taskTitle).first()).toBeVisible({ timeout: 20_000 });

    await signOut(pageA);
    await contextA.close();

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    const second = await signIn(pageB, emailB!, passwordB!);
    test.skip(!second, 'second demo account is not configured');
    await expect(pageB.getByText(taskTitle)).toHaveCount(0);
    await signOut(pageB);
    await contextB.close();
  });

  test('realtime brings a task to a second signed-in tab', async ({ browser }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    const okA = await signIn(pageA, emailA!, passwordA!);
    test.skip(!okA, 'cloud sign-in is not configured');

    // Seed a task so page B can prove it has loaded the account and subscribed
    // to Postgres changes before the realtime assertion.
    const seedTitle = uniqueTitle();
    const seedSaved = pageA.waitForResponse(
      (response) =>
        response.url().includes('/rest/v1/planner_state') &&
        ['POST', 'PATCH'].includes(response.request().method()),
      { timeout: 15_000 },
    );
    await createTask(pageA, seedTitle);
    await seedSaved;

    await pageB.goto('./');
    await expect(pageB.getByText('Cloud', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(pageB.getByText(seedTitle).first()).toBeVisible({ timeout: 20_000 });

    const taskTitle = uniqueTitle();
    await createTask(pageA, taskTitle);
    await expect(pageB.getByText(taskTitle).first()).toBeVisible({ timeout: 20_000 });

    await context.close();
  });
});
