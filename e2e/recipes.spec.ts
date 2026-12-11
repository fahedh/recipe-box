import { expect, test, type Page } from '@playwright/test';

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

const pancakes = {
  id: 'pancakes-1',
  name: 'Pancakes',
  ingredients: ['2 eggs', '1 cup flour'],
  steps: ['Mix the eggs and flour', 'Fry in a hot pan', 'Serve warm'],
  updatedAt: 1,
};

async function seed(page: Page): Promise<void> {
  await page.addInitScript((recipe) => {
    if (!window.localStorage.getItem('recipe-box:v1')) {
      window.localStorage.setItem('recipe-box:v1', JSON.stringify([recipe]));
    }
  }, pancakes);
}

test('opening a recipe shows big numbered steps on a phone without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page);
  await page.goto('/recipes/');
  await page.getByRole('link', { name: 'Pancakes' }).click();

  await expect(page.getByRole('heading', { name: 'Pancakes' })).toBeVisible();
  await expect(page.locator('#view-ingredients li')).toHaveText(['2 eggs', '1 cup flour']);
  const steps = page.locator('#view-steps li');
  await expect(steps).toHaveText(['Mix the eggs and flour', 'Fry in a hot pan', 'Serve warm']);
  expect(await page.locator('#view-steps').evaluate((el) => getComputedStyle(el).listStyleType)).toBe(
    'decimal',
  );
  for (const li of await steps.all()) {
    const size = await li.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(20);
  }
  for (const name of ['Back', 'Edit']) {
    const target = page.getByRole(name === 'Back' ? 'link' : 'button', { name, exact: true });
    const box = await target.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(48);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('a recipe opens directly from its own address and Back returns to the list', async ({ page }) => {
  await seed(page);
  await page.goto('/recipes/?id=pancakes-1');
  await expect(page.getByRole('heading', { name: 'Pancakes' })).toBeVisible();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.locator('.recipe-row', { hasText: 'Pancakes' })).toBeVisible();
});

test('an unknown recipe address shows a plain message and a way back', async ({ page }) => {
  await page.goto('/recipes/?id=nothing-here');
  await expect(page.getByText('could not be found')).toBeVisible();
  await page.getByRole('link', { name: 'Back to recipes' }).click();
  await expect(page.getByRole('button', { name: 'Add your first recipe' })).toBeVisible();
});

test('an edited recipe keeps its change after reloading', async ({ page }) => {
  await seed(page);
  await page.goto('/recipes/?id=pancakes-1');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Pancakes');
  await expect(page.getByLabel('Steps')).toHaveValue('Mix the eggs and flour\nFry in a hot pan\nServe warm');
  await page.getByLabel('Name').fill('Thick pancakes');
  await page.getByLabel('Steps').fill('Mix\nFry');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('heading', { name: 'Thick pancakes' })).toBeVisible();
  await expect(page.locator('#view-steps li')).toHaveText(['Mix', 'Fry']);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Thick pancakes' })).toBeVisible();
  await expect(page.locator('#view-steps li')).toHaveText(['Mix', 'Fry']);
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
