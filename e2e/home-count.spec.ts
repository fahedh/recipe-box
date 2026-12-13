import { expect, test, type Page } from '@playwright/test';
import { exerciseHomeSearch } from './home-search-checks';

test('home search keeps the saved total beside the field on a phone through filtering and saved changes', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Expected the configured task server');
  await exerciseHomeSearch(page, baseURL, { width: 320, height: 740 });
});

test('home search keeps the saved total beside the field on desktop through filtering and saved changes', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Expected the configured task server');
  await exerciseHomeSearch(page, baseURL, { width: 1280, height: 800 });
});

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
  await expect(count).toHaveText('Your list is empty');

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

for (const size of [
  { name: 'phone', width: 412, height: 915 },
  { name: 'desktop', width: 1280, height: 800 },
]) {
  test(`shopping list count is readable, below the heading and not overflowing on ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/');
    await setRecipes(page, 2);
    await page.evaluate(() =>
      window.localStorage.setItem(
        'recipe-box:shopping-list:v1',
        JSON.stringify([
          { text: 'Milk', checked: false },
          { text: 'Soap', checked: true },
        ]),
      ),
    );
    await page.goto('/shopping-list/');
    const count = page.locator('#shopping-count');
    await expect(count).toBeVisible();
    await expect(count).toHaveText('2 items');

    const heading = await page.getByRole('heading', { name: 'Shopping list', level: 1 }).boundingBox();
    const box = await count.boundingBox();
    const picker = await page.getByRole('heading', { name: 'Pick recipes' }).boundingBox();
    if (!heading || !box || !picker) throw new Error('Expected the heading, count and recipe picker to be laid out');
    // Directly below the page heading and before the recipe picker.
    expect(box.y).toBeGreaterThanOrEqual(heading.y + heading.height - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(picker.y);
    // Inside the screen.
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(box.height).toBeGreaterThan(0);

    const fontSize = await count.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(18);

    const overflow = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
  });
}

test('shopping list count and list stay unchanged when saving is blocked', async ({ page }) => {
  await page.goto('/');
  await setRecipes(page, 2);
  await page.evaluate(() =>
    window.localStorage.setItem(
      'recipe-box:shopping-list:v1',
      JSON.stringify([
        { text: 'Milk', checked: false },
        { text: 'Soap', checked: false },
        { text: 'Bread', checked: false },
      ]),
    ),
  );
  await page.goto('/shopping-list/');
  const count = page.locator('#shopping-count');
  const rows = page.locator('#shopping-items li');
  await expect(count).toHaveText('3 items');

  // A successful removal first, so Undo is available when saving is blocked.
  await page.getByRole('button', { name: 'Remove Bread' }).click();
  await expect(count).toHaveText('2 items');
  await expect(rows).toHaveText(['MilkRemove', 'SoapRemove']);

  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('blocked');
    };
  });
  const savedError = page.locator('#shopping-error');

  // Manual addition fails.
  await page.getByLabel('Item', { exact: true }).fill('Eggs');
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(savedError).toContainText('could not be saved');
  await expect(count).toHaveText('2 items');
  await expect(rows).toHaveText(['MilkRemove', 'SoapRemove']);

  // Adding from a recipe fails.
  await page.getByRole('checkbox', { name: 'Recipe 0' }).check();
  await page.getByRole('button', { name: 'Add ingredients' }).click();
  await expect(savedError).toContainText('could not be saved');
  await expect(count).toHaveText('2 items');
  await expect(rows).toHaveText(['MilkRemove', 'SoapRemove']);

  // Removal fails.
  await page.getByRole('button', { name: 'Remove Soap' }).click();
  await expect(savedError).toContainText('could not be saved');
  await expect(count).toHaveText('2 items');
  await expect(rows).toHaveText(['MilkRemove', 'SoapRemove']);

  // Undo fails.
  await page.getByRole('button', { name: 'Undo last removal' }).click();
  await expect(savedError).toContainText('could not be saved');
  await expect(count).toHaveText('2 items');
  await expect(rows).toHaveText(['MilkRemove', 'SoapRemove']);

  // Nothing new was stored: after a reload the saved list still has 2 items.
  await page.reload();
  await expect(count).toHaveText('2 items');
  await expect(rows).toHaveText(['MilkRemove', 'SoapRemove']);
});

test('home page count updates when coming back after a change', async ({ page }) => {
  await page.goto('/');
  await setRecipes(page, 2);
  await page.getByRole('link', { name: 'My recipes', exact: true }).click();
  await page.goBack();
  await expect(page.locator('#recipe-count')).toHaveText('2 recipes saved');

  await page.getByRole('link', { name: 'My recipes', exact: true }).click();
  await setRecipes(page, 1);
  await page.goBack();
  await expect(page.locator('#recipe-count')).toHaveText('1 recipe saved');
});
