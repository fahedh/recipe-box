import { chromium, expect as browserExpect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { CHANGED_KEY, STORAGE_KEY } from './recipes';

let server: ViteDevServer | undefined;
let browser: Browser;
let context: BrowserContext | undefined;

beforeAll(async () => {
  // Cold startup has its own budget, separate from the page interactions.
  // Own a server from this task's files; never reuse the PC's preview on port 5173.
  server = await createServer({
    configFile: false,
    server: { host: '127.0.0.1', port: 5175, strictPort: true },
  });
  await server.listen();
  // Match the existing npm-test browser check, without adding a browser download.
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
}, 60_000);

afterEach(async () => {
  // Vitest runs this even on timeout; closing the page interrupts pending actions.
  // A finally inside the timed test alone can still be waiting when the next starts.
  const finishedContext = context;
  context = undefined;
  await finishedContext?.close();
});

afterAll(async () => {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
});

async function withRecipesPage(check: (page: Page) => Promise<void>): Promise<void> {
  context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  // Outside the Playwright runner, actions otherwise default to no timeout.
  context.setDefaultTimeout(10_000);
  context.setDefaultNavigationTimeout(10_000);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await check(page);
  expect(errors).toEqual([]);
}

it('blocked-recipe-storage: a throwing localStorage getter keeps Add, draft saving and backup controls usable', async () => {
  await withRecipesPage(async (page) => {
    // Fail property access itself, before the page module initializes, not just setItem.
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('Storage is blocked', 'SecurityError'); },
      });
    });
    await page.goto('http://127.0.0.1:5175/recipes/');
    await browserExpect(page.locator('#empty-state')).toBeVisible();
    await page.getByRole('button', { name: 'Add your first recipe' }).click();
    await browserExpect(page.locator('#form-view')).toBeVisible();
    const draft = { name: 'Family soup', ingredients: '2 carrots\n\n 1 onion ', steps: 'Chop\nSimmer\n' };
    await page.getByLabel('Name', { exact: true }).fill(draft.name);
    await page.getByLabel('Ingredients', { exact: true }).fill(draft.ingredients);
    await page.getByLabel('Steps', { exact: true }).fill(draft.steps);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await browserExpect(page.locator('#form-error')).toHaveText(
      'The recipe could not be saved. The phone may be out of room or blocking storage.',
    );
    await browserExpect(page.locator('#form-view')).toBeVisible();
    await browserExpect(page.getByLabel('Name', { exact: true })).toHaveValue(draft.name);
    await browserExpect(page.getByLabel('Ingredients', { exact: true })).toHaveValue(draft.ingredients);
    await browserExpect(page.getByLabel('Steps', { exact: true })).toHaveValue(draft.steps);

    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    await browserExpect(page.locator('#backup-message')).toHaveText('You have no recipes to export yet.');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await (await chooser).setFiles({
      name: 'recipe-box-export.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({
        app: 'recipe-box', version: 1, exportedAt: '2026-12-12T00:00:00.000Z',
        recipes: [{ id: 'soup', name: draft.name, ingredients: ['carrots'], steps: ['Cook'], updatedAt: 1 }],
      })),
    });
    await browserExpect(page.locator('#backup-message')).toHaveText(
      'The recipes could not be saved. The phone may be out of room or blocking storage. Nothing was changed.',
    );
    await browserExpect(page.locator('.recipe-row')).toHaveCount(0);

    // Direct recipe addresses also load safely when recipes cannot be read.
    await page.goto('http://127.0.0.1:5175/recipes/?id=soup');
    await browserExpect(page.locator('#missing-view')).toBeVisible();
  });
}, 30_000);

it('recipe-storage-normal: saving, editing, deleting and export-import keep the saved format and backup behavior', async () => {
  await withRecipesPage(async (page) => {
    await page.goto('http://127.0.0.1:5175/recipes/');
    await page.getByRole('button', { name: 'Add your first recipe' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Family soup');
    await page.getByLabel('Ingredients', { exact: true }).fill('2 carrots\n\n1 onion');
    await page.getByLabel('Steps', { exact: true }).fill('Chop\nSimmer');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family soup']);
    await page.reload();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family soup']);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY);
    expect(saved).toEqual([{
      id: expect.any(String), name: 'Family soup', ingredients: ['2 carrots', '1 onion'],
      steps: ['Chop', 'Simmer'], updatedAt: expect.any(Number),
    }]);

    await page.getByRole('link', { name: 'Family soup', exact: true }).click();
    await browserExpect(page.locator('#view-steps li')).toHaveText(['Chop', 'Simmer']);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill('Carrot soup');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.reload();
    await browserExpect(page.locator('#view-name')).toHaveText('Carrot soup');
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await browserExpect(page.locator('#export-reminder')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('recipe-box-export.json');
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const backup = Buffer.concat(chunks);
    const edited = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY);
    expect(edited).toEqual([{ ...saved[0], name: 'Carrot soup', updatedAt: expect.any(Number) }]);
    expect(JSON.parse(backup.toString('utf8'))).toEqual({
      app: 'recipe-box', version: 1, exportedAt: expect.any(String), recipes: edited,
    });
    await browserExpect(page.locator('#backup-message')).toHaveText('Saved 1 recipe to recipe-box-export.json.');
    await page.reload();
    await browserExpect(page.locator('#export-reminder')).toBeHidden();
    expect(await page.evaluate((key) => localStorage.getItem(key), CHANGED_KEY)).toBe('0');

    await page.getByRole('link', { name: 'Carrot soup', exact: true }).click();
    await page.getByRole('button', { name: 'Delete recipe', exact: true }).click();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await browserExpect(page.locator('#view-name')).toHaveText('Carrot soup');
    await page.getByRole('button', { name: 'Delete recipe', exact: true }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.reload();
    await browserExpect(page.locator('#empty-state')).toBeVisible();

    const file = { name: 'recipe-box-export.json', mimeType: 'application/json', buffer: backup };
    await page.locator('#import-file').setInputFiles(file);
    await browserExpect(page.locator('#backup-message')).toHaveText('Done: 1 recipe added.');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Carrot soup']);
    await browserExpect(page.locator('#export-reminder')).toBeVisible();
    await page.locator('#import-file').setInputFiles(file);
    await browserExpect(page.locator('#backup-message')).toHaveText('Nothing new to add. All of those recipes are already here.');
    await page.reload();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Carrot soup']);
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY)).toEqual(edited);
  });
}, 45_000);
