import { readFileSync } from 'node:fs';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const recipes = [
  {
    id: 'pancakes-1',
    name: 'Pancakes',
    ingredients: ['2 eggs', '1 cup flour'],
    steps: ['Mix the eggs and flour', 'Fry in a hot pan'],
    updatedAt: 1,
  },
  {
    id: 'soup-1',
    name: 'Tomato soup',
    ingredients: ['6 tomatoes'],
    steps: ['Boil', 'Blend'],
    updatedAt: 2,
  },
];

/** Put recipes straight into the phone's storage, with no "changed" reminder. */
async function saveInBrowser(page: Page): Promise<void> {
  await page.goto('/recipes/');
  await page.evaluate((list) => {
    window.localStorage.setItem('recipe-box:v1', JSON.stringify(list));
    window.localStorage.removeItem('recipe-box:changed-since-export:v1');
  }, recipes);
  await page.reload();
}

async function exportFile(page: Page, testInfo: TestInfo): Promise<string> {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('recipe-box-export.json');
  const path = testInfo.outputPath('recipe-box-export.json');
  await download.saveAs(path);
  return path;
}

async function noSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test('export-file: Export downloads one file with all the recipes', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await saveInBrowser(page);
  const path = await exportFile(page, testInfo);

  const file = JSON.parse(readFileSync(path, 'utf8')) as { app: string; version: number; recipes: unknown[] };
  expect(file.app).toBe('recipe-box');
  expect(file.version).toBe(1);
  expect(file.recipes).toEqual(recipes);
  await expect(page.getByRole('status').filter({ hasText: 'Saved 2 recipes' })).toBeVisible();
  await noSidewaysScroll(page);
});

test('import-file: importing brings recipes back into an empty browser and twice does not duplicate', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await saveInBrowser(page);
  const path = await exportFile(page, testInfo);

  // An empty browser.
  await page.evaluate(() => {
    window.localStorage.clear();
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Add your first recipe' })).toBeVisible();

  await page.locator('#import-file').setInputFiles(path);
  await expect(page.getByText('Done: 2 recipes added.')).toBeVisible();
  await expect(page.locator('.recipe-row')).toHaveText(['Pancakes', 'Tomato soup']);

  await page.locator('#import-file').setInputFiles(path);
  await expect(page.getByText('Nothing new to add')).toBeVisible();
  await expect(page.locator('.recipe-row')).toHaveCount(2);

  // Still there after closing and reopening.
  await page.reload();
  await expect(page.locator('.recipe-row')).toHaveCount(2);
  await noSidewaysScroll(page);
});

test('a wrong or corrupt file gives a plain message and changes nothing', async ({ page }) => {
  await saveInBrowser(page);
  const before = await page.evaluate(() => window.localStorage.getItem('recipe-box:v1'));

  await page.locator('#import-file').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{this is not json'),
  });
  await expect(page.getByText('Nothing was changed')).toBeVisible();

  await page.locator('#import-file').setInputFiles({
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ hello: 'world' })),
  });
  await expect(page.getByText('not a Recipe Box file')).toBeVisible();

  expect(await page.evaluate(() => window.localStorage.getItem('recipe-box:v1'))).toBe(before);
  await expect(page.locator('.recipe-row')).toHaveCount(2);
});

test('confirm-delete: cancelling keeps the recipe and confirming removes it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await saveInBrowser(page);
  await page.getByRole('link', { name: 'Pancakes' }).click();

  // Cancel keeps it.
  await page.getByRole('button', { name: 'Delete recipe' }).click();
  await expect(page.getByRole('heading', { name: 'Delete this recipe?' })).toBeVisible();
  for (const name of ['Delete', 'Cancel']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
  }
  await noSidewaysScroll(page);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pancakes' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pancakes' })).toBeVisible();

  // Confirm removes it.
  await page.getByRole('button', { name: 'Delete recipe' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.locator('.recipe-row')).toHaveText(['Tomato soup']);
  await page.reload();
  await expect(page.locator('.recipe-row')).toHaveText(['Tomato soup']);
});

test('export-reminder: shows after a change and goes away after exporting', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await saveInBrowser(page);
  const reminder = page.locator('#export-reminder');
  await expect(reminder).toBeHidden();

  // Adding a recipe brings the reminder.
  await page.getByRole('button', { name: 'Add a recipe' }).click();
  await page.getByLabel('Name').fill('Salad');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(reminder).toBeVisible();
  await expect(reminder).toContainText('changed your recipes');
  await page.reload();
  await expect(reminder).toBeVisible();
  await noSidewaysScroll(page);

  // Exporting makes it go away, and it stays away after a reload.
  await exportFile(page, testInfo);
  await expect(reminder).toBeHidden();
  await page.reload();
  await expect(reminder).toBeHidden();

  // Editing and deleting bring it back.
  await page.getByRole('link', { name: 'Salad' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Name').fill('Green salad');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(reminder).toBeVisible();
  await exportFile(page, testInfo);
  await expect(reminder).toBeHidden();
  await page.getByRole('link', { name: 'Green salad' }).click();
  await page.getByRole('button', { name: 'Delete recipe' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(reminder).toBeVisible();
});
