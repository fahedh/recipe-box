import { expect, test, type Page } from '@playwright/test';

function recipes(count: number): unknown[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `r-${i}`,
    name: `Recipe ${i}`,
    ingredients: ['eggs'],
    steps: ['Cook'],
    updatedAt: i,
  }));
}

async function setRecipes(page: Page, count: number): Promise<void> {
  await page.evaluate(
    (list) => window.localStorage.setItem('recipe-box:v1', JSON.stringify(list)),
    recipes(count),
  );
}

test('home page shows the saved recipe count with the right words', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#recipe-count')).toHaveText('No recipes yet');

  await setRecipes(page, 1);
  await page.reload();
  await expect(page.locator('#recipe-count')).toHaveText('1 recipe saved');

  await setRecipes(page, 12);
  await page.reload();
  await expect(page.locator('#recipe-count')).toHaveText('12 recipes saved');
});

// The shopping list count lives in this file so the approved e2e:home-count command runs it.
test('shopping list shows its item count through add, duplicate, tick, remove, undo and reload', async ({ page }) => {
  await page.goto('/shopping-list/');
  const count = page.locator('#shopping-count');
  await expect(count).toHaveText('0 items');

  await page.getByLabel('Item', { exact: true }).fill('Milk');
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(count).toHaveText('1 item');

  await page.getByLabel('Item', { exact: true }).fill(' milk ');
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(count).toHaveText('1 item');

  await page.getByLabel('Item', { exact: true }).fill('Soap');
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(count).toHaveText('2 items');

  await page.getByRole('checkbox', { name: 'Milk' }).check();
  await expect(count).toHaveText('2 items');

  await page.reload();
  await expect(count).toHaveText('2 items');

  await page.getByRole('button', { name: 'Remove Soap' }).click();
  await expect(count).toHaveText('1 item');
  await page.getByRole('button', { name: 'Undo last removal' }).click();
  await expect(count).toHaveText('2 items');
});

test('shopping list count rises after adding ingredients from a recipe', async ({ page }) => {
  await page.goto('/');
  await setRecipes(page, 2);
  await page.goto('/shopping-list/');
  await page.getByRole('checkbox', { name: 'Recipe 0' }).check();
  await page.getByRole('checkbox', { name: 'Recipe 1' }).check();
  await page.getByRole('button', { name: 'Add ingredients' }).click();
  // Both recipes list only "eggs", so duplicates collapse to one item.
  await expect(page.locator('#shopping-count')).toHaveText('1 item');
});

test('home page count updates when coming back after a change', async ({ page }) => {
  await page.goto('/');
  await setRecipes(page, 2);
  await page.getByRole('link', { name: 'Recipes' }).click();
  await page.goBack();
  await expect(page.locator('#recipe-count')).toHaveText('2 recipes saved');

  await page.getByRole('link', { name: 'Recipes' }).click();
  await setRecipes(page, 1);
  await page.goBack();
  await expect(page.locator('#recipe-count')).toHaveText('1 recipe saved');
});
