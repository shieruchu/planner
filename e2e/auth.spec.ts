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
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Password').fill(password);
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
    page,
  }) => {
    const signedIn = await signIn(page, emailA!, passwordA!);
    test.skip(!signedIn, 'this build has no cloud sign-in');
    const taskTitle = uniqueTitle();

    await createTask(page, taskTitle);
    await page.reload();
    await expect(page.getByText(taskTitle).first()).toBeVisible({ timeout: 20_000 });

    await signOut(page);
    const second = await signIn(page, emailB!, passwordB!);
    test.skip(!second, 'second demo account is not configured');
    await expect(page.getByText('Cloud', { exact: true })).toBeVisible();
    await expect(page.getByText(taskTitle)).toHaveCount(0);
    await signOut(page);
  });

  test('realtime brings a task to a second signed-in tab', async ({ browser }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    const okA = await signIn(pageA, emailA!, passwordA!);
    const okB = await signIn(pageB, emailA!, passwordA!);
    test.skip(!okA || !okB, 'cloud sign-in is not configured');

    // Both tabs use the same account A.
    if ((await pageB.getByText('Cloud', { exact: true }).count()) === 0) {
      test.skip(true, 'cloud session is unavailable');
    }

    const taskTitle = uniqueTitle();
    await createTask(pageA, taskTitle);
    await expect(pageB.getByText(taskTitle).first()).toBeVisible({ timeout: 20_000 });

    await contextA.close();
    await contextB.close();
  });
});
