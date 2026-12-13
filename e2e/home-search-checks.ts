import { expect, type Page } from '@playwright/test';
import { followLink } from './navigation-checks';

// Shared by the configured home-count check and npm test's built-site checks.
// Call only with a fresh browser context owned by the check.
export async function exerciseHomeSearch(
  page: Page,
  home: string,
  viewport: { width: number; height: number },
): Promise<void> {
  await page.setViewportSize(viewport);
  await page.goto(home);
  const count = page.locator('#recipe-count');
  const input = page.getByLabel('Find a recipe by an ingredient', { exact: true });
  const rows = page.locator('#recipe-list a');
  await expect(count).toHaveCount(1);
  await expect(count).toHaveText('No recipes yet');
  await expect(rows).toHaveCount(0);
  await expect(page.locator('#no-match')).toBeHidden();
  await expectHomeLayout(page, viewport);

  const recipes = Array.from({ length: 12 }, (_, i) => ({
    id: i === 0 ? 'home / soup & rice' : `home-${i}`,
    name: `Saved recipe ${i + 1}`,
    ingredients: i === 0 ? ['1 tbsp Olive   Oil'] : ['2 eggs'],
    steps: ['Cook until ready.'],
    updatedAt: i,
  }));
  await page.evaluate((list) => localStorage.setItem('recipe-box:v1', JSON.stringify(list)), recipes.slice(0, 1));
  await page.reload();
  await expect(count).toHaveText('1 recipe saved');
  await expect(rows).toHaveText(['Saved recipe 1']);
  await expectHomeLayout(page, viewport);

  await page.evaluate((list) => localStorage.setItem('recipe-box:v1', JSON.stringify(list)), recipes);
  await page.reload();
  await expect(count).toHaveText('12 recipes saved');
  await expect(rows).toHaveCount(12);
  await expectHomeLayout(page, viewport);

  await input.fill('  OLIVE    oil  ');
  await expect(rows).toHaveText(['Saved recipe 1']);
  await expect(count).toHaveText('12 recipes saved');
  await expect(page.locator('#no-match')).toBeHidden();
  await followLink(rows.first());
  await expect(page.locator('#view-name')).toHaveText('Saved recipe 1');
  await expect(page.locator('#view-ingredients li')).toHaveText(['1 tbsp Olive   Oil']);
  await page.goBack();
  await expect(count).toHaveText('12 recipes saved');

  await input.fill('chocolate');
  await expect(rows).toHaveCount(0);
  await expect(page.locator('#no-match')).toHaveText('No recipes use that ingredient');
  await expect(page.locator('#no-match')).toBeVisible();
  await expect(count).toHaveText('12 recipes saved');
  await input.fill('   ');
  await expect(rows).toHaveCount(12);
  await expect(page.locator('#no-match')).toBeHidden();
  // A recipe name alone must not match its ingredients.
  await input.fill('Saved recipe');
  await expect(rows).toHaveCount(0);
  await expect(count).toHaveText('12 recipes saved');

  // Change the stored recipes through the real form while Home is in history.
  await input.fill('olive oil');
  const myRecipes = page.getByRole('link', { name: 'My recipes', exact: true });
  await expect(myRecipes).toHaveText('My recipes');
  await expect(myRecipes).toHaveAttribute('href', 'recipes/');
  await expect(myRecipes).toHaveClass('button');
  await followLink(myRecipes);
  await expect(page).toHaveURL(new URL('recipes/', home).href);
  await expect(page.getByRole('heading', { name: 'Recipes', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Saved recipes', exact: true })).toBeVisible();
  await expect(page.locator('.recipe-row')).toHaveCount(12);
  await page.getByRole('button', { name: 'Add a recipe', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('New soup');
  await page.getByLabel('Ingredients', { exact: true }).fill('Olive oil');
  await page.getByLabel('Steps', { exact: true }).fill('Simmer.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('link', { name: 'New soup', exact: true })).toBeVisible();
  await page.goBack();
  await expect(count).toHaveText('13 recipes saved');
  // Back may restore the search or recreate the document. Check either path.
  if (await input.inputValue()) {
    await expect(rows).toHaveText(['Saved recipe 1', 'New soup']);
  } else {
    await expect(rows).toHaveCount(13);
  }
  await input.fill('olive oil');
  await expect(rows).toHaveText(['Saved recipe 1', 'New soup']);

  await followLink(page.getByRole('link', { name: 'My recipes', exact: true }));
  await followLink(page.getByRole('link', { name: 'New soup', exact: true }));
  await page.getByRole('button', { name: 'Delete recipe', exact: true }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await followLink(page.getByRole('link', { name: 'Home', exact: true }));
  await expect(count).toHaveText('12 recipes saved');
  await expect(rows).toHaveCount(12);
  await input.fill('olive oil');
  await expect(rows).toHaveText(['Saved recipe 1']);
  await expectHomeLayout(page, viewport);
  // Home search and navigation must not rewrite the existing recipes.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('recipe-box:v1') ?? '[]')))
    .toEqual(recipes);
}

async function expectHomeLayout(page: Page, viewport: { width: number; height: number }): Promise<void> {
  const count = page.locator('#recipe-count');
  const input = page.locator('#recipe-search');
  await expect(count).toBeInViewport({ ratio: 1 });
  await expect(input).toBeInViewport({ ratio: 1 });
  const box = await count.boundingBox();
  const field = await input.boundingBox();
  if (!box || !field) throw new Error('Expected Home search and count to be laid out');
  expect(box.x).toBeGreaterThanOrEqual(field.x + field.width + 10);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y).toBeLessThan(field.y + field.height);
  expect(box.y + box.height).toBeGreaterThan(field.y);
  expect(field.width).toBeGreaterThanOrEqual(100);
  expect(field.height).toBeGreaterThanOrEqual(48);
  const layout = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
    countFont: parseFloat(getComputedStyle(document.getElementById('recipe-count')!).fontSize),
  }));
  expect(layout.scroll).toBeLessThanOrEqual(layout.width);
  expect(layout.bodyFont).toBeGreaterThanOrEqual(20);
  expect(layout.countFont).toBeGreaterThanOrEqual(20);
}
