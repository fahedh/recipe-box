import { expect, test } from '@playwright/test';

// Playwright gives this test a fresh browser context. All sample data is entered
// through the form; no saved family data or application helpers are used.
test('on a phone, find a recipe by ingredient and build a shopping list that survives reload', async ({ page }) => {
  await page.goto('/recipes/');
  await page.getByRole('button', { name: 'Add your first recipe', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Tomato beans');
  await page.getByLabel('Ingredients', { exact: true }).fill(
    '250 g cherry tomatoes\n1 tin beans\n1 tbsp olive oil\n1 tsp salt',
  );
  await page.getByLabel('Steps', { exact: true }).fill(
    'Slice the tomatoes.\nWarm the beans with olive oil and salt.\nStir in the tomatoes and serve.',
  );
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Tomato beans', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Add a recipe', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Simple rice');
  // The shared ingredient lines also differ in capitals and spacing.
  await page.getByLabel('Ingredients', { exact: true }).fill(
    '1 cup rice\n1 tbsp OLIVE   OIL\n1 tsp SALT',
  );
  await page.getByLabel('Steps', { exact: true }).fill(
    'Rinse the rice.\nSimmer with water, olive oil and salt.',
  );
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  const recipes = page.getByRole('region', { name: 'Saved recipes', exact: true });
  await expect(recipes.getByRole('link')).toHaveText(['Tomato beans', 'Simple rice']);
  await page.getByLabel('Find a recipe by an ingredient', { exact: true }).fill(
    '  ChErRy   ToMaToEs  ',
  );
  await expect(recipes.getByRole('link')).toHaveText(['Tomato beans']);
  await expect(page.getByRole('link', { name: 'Simple rice', exact: true })).toHaveCount(0);
  await recipes.getByRole('link', { name: 'Tomato beans', exact: true }).click();

  const recipe = page.getByRole('region', { name: 'Recipe', exact: true });
  await expect(recipe.getByRole('heading', { name: 'Tomato beans', exact: true })).toBeVisible();
  await expect(recipe.locator('ol li')).toHaveText([
    'Slice the tomatoes.',
    'Warm the beans with olive oil and salt.',
    'Stir in the tomatoes and serve.',
  ]);

  await page.getByRole('navigation', { name: 'Main', exact: true })
    .getByRole('link', { name: 'Shopping list', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Shopping list', exact: true })).toBeVisible();
  const picker = page.getByRole('group', { name: 'Recipes for this week', exact: true });
  await picker.getByRole('checkbox', { name: 'Tomato beans', exact: true }).check();
  await picker.getByRole('checkbox', { name: 'Simple rice', exact: true }).check();
  await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();

  const shopping = page.getByRole('region', { name: 'Your list', exact: true });
  const itemLabels = shopping.locator('li label');
  const combinedItems = [
    '250 g cherry tomatoes',
    '1 tin beans',
    '1 tbsp olive oil',
    '1 tsp salt',
    '1 cup rice',
  ];
  await expect(itemLabels).toHaveText(combinedItems);
  await expect(shopping.getByRole('checkbox', { name: /^1 tbsp olive oil$/i })).toHaveCount(1);
  await expect(shopping.getByRole('checkbox', { name: /^1 tsp salt$/i })).toHaveCount(1);

  await page.getByLabel('Item', { exact: true }).fill('Dish soap');
  await page.getByRole('button', { name: 'Add item', exact: true }).click();
  await expect(itemLabels).toHaveText([...combinedItems, 'Dish soap']);
  await shopping.getByRole('checkbox', { name: '1 tin beans', exact: true }).check();
  await expect(shopping.getByRole('checkbox', { name: '1 tin beans', exact: true })).toBeChecked();
  await shopping.getByRole('button', { name: 'Remove 1 cup rice', exact: true }).click();
  const savedItems = [
    '250 g cherry tomatoes',
    '1 tin beans',
    '1 tbsp olive oil',
    '1 tsp salt',
    'Dish soap',
  ];
  await expect(itemLabels).toHaveText(savedItems);
  await expect(shopping.getByRole('checkbox', { name: '1 cup rice', exact: true })).toHaveCount(0);

  await page.reload();
  await expect(itemLabels).toHaveText(savedItems);
  await expect(shopping.getByRole('checkbox', { name: '1 tin beans', exact: true })).toBeChecked();
  await expect(shopping.getByRole('checkbox', { name: 'Dish soap', exact: true })).not.toBeChecked();
  await expect(shopping.getByRole('checkbox', { name: '1 cup rice', exact: true })).toHaveCount(0);
});
