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
