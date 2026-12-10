import { expect, test } from '@playwright/test';

test('empty first visit shows the big Add your first recipe button', async ({ page }) => {
  await page.goto('/recipes/');
  const button = page.getByRole('button', { name: 'Add your first recipe' });
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
  await expect(page.locator('.recipe-row')).toHaveCount(0);
});

test('a recipe added is kept after reloading the page', async ({ page }) => {
  await page.goto('/recipes/');
  await page.getByRole('button', { name: 'Add your first recipe' }).click();
  await page.getByLabel('Name').fill('Pancakes');
  await page.getByLabel('Ingredients').fill('2 eggs\n\n1 cup flour\n');
  await page.getByLabel('Steps').fill('Mix it\nFry it');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.recipe-row', { hasText: 'Pancakes' })).toBeVisible();

  await page.reload();
  await expect(page.locator('.recipe-row', { hasText: 'Pancakes' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add your first recipe' })).toBeHidden();

  const saved = await page.evaluate(() => window.localStorage.getItem('recipe-box:v1'));
  expect(JSON.parse(saved ?? '[]')[0]).toMatchObject({
    name: 'Pancakes',
    ingredients: ['2 eggs', '1 cup flour'],
    steps: ['Mix it', 'Fry it'],
  });
});

test('an empty name is not saved', async ({ page }) => {
  await page.goto('/recipes/');
  await page.getByRole('button', { name: 'Add your first recipe' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('name');
  await expect(page.locator('.recipe-row')).toHaveCount(0);
});

test('the recipes page does not scroll sideways on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/recipes/');
  await page.getByRole('button', { name: 'Add your first recipe' }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
