import { readFile, readdir } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect as browserExpect, type Browser, type Page } from '@playwright/test';
import { build } from 'vite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { exerciseHomeSearch } from '../e2e/home-search-checks';
import { followLink } from '../e2e/navigation-checks';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const prefix = '/recipe-box/';
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

type Upload = Map<string, Buffer>;
let upload: Upload;
const generated: Upload = new Map();
const dependencies = new Set<string>();

async function readUpload(root: string, directory = ''): Promise<Upload> {
  const files: Upload = new Map();
  for (const entry of await readdir(resolve(root, directory), { withFileTypes: true })) {
    const path = `${directory}${entry.name}`;
    if (entry.isDirectory()) {
      for (const [name, bytes] of await readUpload(root, `${path}/`)) files.set(name, bytes);
    } else if (entry.isFile()) {
      files.set(`${prefix}${path}`, await readFile(resolve(root, path)));
    } else {
      throw new Error(`Unexpected non-file in publishing root: ${path}`);
    }
  }
  return files;
}

// Serve only the manifest-selected package: no Vite server, transforms, root
// fallback, or SPA fallback that could hide an incorrect GitHub Pages URL.
async function staticSite(files: Upload): Promise<{ server: Server; address: string }> {
  const server = createServer((request, response) => {
    void (async () => {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      const path = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
      const bytes = files.get(path);
      if (!bytes) {
        response.writeHead(404).end('Not found');
        return;
      }
      response.writeHead(200, {
        'Content-Type': contentTypes[extname(path)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      }).end(bytes);
    })().catch(() => response.writeHead(400).end('Bad request'));
  });
  await new Promise<void>((accept, reject) => {
    server.once('error', reject);
    // Own an unused port, never the PC's preview or another task's server.
    server.listen(0, '127.0.0.1', accept);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP server');
  return { server, address: `http://127.0.0.1:${address.port}${prefix}` };
}

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((accept, reject) => server.close((error) => error ? reject(error) : accept()));
}

let browser: Browser;
let site: Awaited<ReturnType<typeof staticSite>>;

beforeAll(async () => {
  // Use the build/root contract reviewed on main in task #18. A reversion to
  // the old source-file list must fail, even if dist happens to be complete.
  const manifest = JSON.parse(await readFile(resolve(projectRoot, 'publish-upload.json'), 'utf8'));
  expect(manifest).toEqual({
    version: 1,
    target: { account: 'fahedh', project: 'recipe-box', service: 'gh-pages', environment: 'github-pages' },
    build: 'build',
    root: 'dist',
  });
  const pkg = JSON.parse(await readFile(resolve(projectRoot, 'package.json'), 'utf8'));
  expect(pkg.scripts[manifest.build]).toBe('vite build');
  // npm run check runs tests BEFORE its final build. Build here as well so a
  // clean checkout and changes to any page/module are always tested, not stale dist.
  const result = await build({ configFile: resolve(projectRoot, 'vite.config.ts') });
  for (const bundle of Array.isArray(result) ? result : [result]) {
    if (!('output' in bundle)) throw new Error('Expected a completed production build');
    for (const artifact of bundle.output) {
      const source = artifact.type === 'chunk' ? artifact.code : artifact.source;
      generated.set(`${prefix}${artifact.fileName}`,
        typeof source === 'string' ? Buffer.from(source, 'utf8') : Buffer.from(source));
      if (artifact.type === 'chunk') {
        for (const dependency of [...artifact.imports, ...artifact.dynamicImports]) {
          dependencies.add(`${prefix}${dependency}`);
        }
      }
    }
  }
  upload = await readUpload(resolve(projectRoot, manifest.root));
  site = await staticSite(upload);
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
}, 60_000);

afterAll(async () => {
  try {
    await browser?.close();
  } finally {
    if (site) await closeServer(site.server);
  }
});

async function auditAssets(page: Page): Promise<void> {
  const assets = await page.locator('script[src], link[rel="stylesheet"], link[rel="modulepreload"]')
    .evaluateAll((elements) => elements.map((element) => {
      const script = element.tagName === 'SCRIPT';
      return {
        url: new URL(element.getAttribute(script ? 'src' : 'href') ?? '', document.baseURI).href,
        javascript: script || element.getAttribute('rel') === 'modulepreload',
      };
    }));
  expect(assets.some((asset) => asset.javascript)).toBe(true);
  expect(assets.some((asset) => !asset.javascript)).toBe(true);
  for (const asset of assets) {
    const url = new URL(asset.url);
    expect(url.origin).toBe(new URL(page.url()).origin);
    expect(url.pathname).toMatch(/^\/recipe-box\/assets\//);
    expect(url.pathname).not.toMatch(/\.tsx?$/);
    const response = await page.request.get(asset.url);
    if (response.status() !== 200) {
      throw new Error(`Production asset ${asset.url} returned ${response.status()}`);
    }
    expect(response.headers()['content-type']).toMatch(asset.javascript
      ? /^(text|application)\/javascript\b/ : /^text\/css\b/);
    expect((await response.body()).length).toBeGreaterThan(0);
  }
}

async function openDirectly(page: Page, address: string): Promise<void> {
  const response = await page.goto(address);
  expect(response?.status()).toBe(200);
  expect(response?.headers()['content-type']).toMatch(/^text\/html\b/);
  await auditAssets(page);
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    font: Number.parseFloat(getComputedStyle(document.body).fontSize),
  }));
  expect(layout.overflow).toBeLessThanOrEqual(0);
  expect(layout.font).toBeGreaterThanOrEqual(20);
}

function watchLoads(page: Page, failures: string[]): void {
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('requestfailed', (request) => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
  page.on('response', (response) => {
    const request = response.request();
    if (!['script', 'stylesheet', 'document'].includes(request.resourceType())) return;
    if (response.status() !== 200) failures.push(`${response.url()}: ${response.status()}`);
    const type = response.headers()['content-type'] ?? '';
    if (request.resourceType() === 'script' && !/^(text|application)\/javascript\b/.test(type)) {
      failures.push(`${response.url()}: unsuitable script type ${type}`);
    }
    if (request.resourceType() === 'stylesheet' && !/^text\/css\b/.test(type)) {
      failures.push(`${response.url()}: unsuitable stylesheet type ${type}`);
    }
  });
}

async function exerciseProduction(viewport: { width: number; height: number }): Promise<void> {
  const options = { viewport, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 };
  const context = await browser.newContext(options);
  const failures: string[] = [];
  const page = await context.newPage();
  watchLoads(page, failures);
  try {
    await openDirectly(page, site.address);
    await browserExpect(page.locator('#recipe-count')).toHaveText('No recipes yet');
    await browserExpect(page.getByRole('link', { name: 'My recipes', exact: true })).toHaveAttribute('href', 'recipes/');
    await followLink(page.getByRole('link', { name: 'My recipes', exact: true }));
    expect(new URL(page.url()).pathname).toBe('/recipe-box/recipes/');
    await auditAssets(page);
    await page.getByRole('button', { name: 'Add your first recipe', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill('Family soup');
    await page.getByLabel('Ingredients', { exact: true }).fill('2 carrots\n1 onion');
    await page.getByLabel('Steps', { exact: true }).fill('Chop the vegetables.\nSimmer until soft.');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family soup']);
    await page.reload();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family soup']);
    await followLink(page.getByRole('link', { name: 'Family soup', exact: true }));
    const recipeAddress = page.url();
    await openDirectly(page, recipeAddress);
    await browserExpect(page.locator('#view-ingredients li')).toHaveText(['2 carrots', '1 onion']);
    await browserExpect(page.locator('#view-steps li')).toHaveText(['Chop the vegetables.', 'Simmer until soft.']);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill('Carrot soup');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.reload();
    await browserExpect(page.locator('#view-name')).toHaveText('Carrot soup');
    await openDirectly(page, `${site.address}recipes/`);

    // A second recipe makes the filtering check meaningful.
    await page.getByRole('button', { name: 'Add a recipe', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill('Rice');
    await page.getByLabel('Ingredients', { exact: true }).fill('1 cup rice');
    await page.getByLabel('Steps', { exact: true }).fill('Simmer.');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.getByLabel('Find a recipe by an ingredient', { exact: true }).fill('  CaRrOtS  ');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Carrot soup']);
    await page.getByLabel('Find a recipe by an ingredient', { exact: true }).fill('bananas');
    await browserExpect(page.locator('#no-match')).toBeVisible();
    await browserExpect(page.locator('.recipe-row')).toHaveCount(0);
    await page.getByLabel('Find a recipe by an ingredient', { exact: true }).fill('');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Carrot soup', 'Rice']);

    const downloadEvent = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const download = await downloadEvent;
    expect(download.suggestedFilename()).toBe('recipe-box-export.json');
    const chunks: Buffer[] = [];
    for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk));
    const backup = Buffer.concat(chunks);
    expect(JSON.parse(backup.toString('utf8'))).toMatchObject({
      app: 'recipe-box', version: 1,
      recipes: [{ name: 'Carrot soup' }, { name: 'Rice' }],
    });
    await browserExpect(page.locator('#export-reminder')).toBeHidden();

    // Import into a genuinely fresh context; no existing browser data is cleared.
    const restoredContext = await browser.newContext(options);
    try {
      const restored = await restoredContext.newPage();
      watchLoads(restored, failures);
      await openDirectly(restored, `${site.address}recipes/`);
      await browserExpect(restored.getByRole('button', { name: 'Add your first recipe', exact: true })).toBeVisible();
      const file = { name: 'recipe-box-export.json', mimeType: 'application/json', buffer: backup };
      const chooser = restored.waitForEvent('filechooser');
      await restored.getByRole('button', { name: 'Import', exact: true }).click();
      await (await chooser).setFiles(file);
      await browserExpect(restored.locator('#backup-message')).toHaveText('Done: 2 recipes added.');
      await browserExpect(restored.locator('.recipe-row')).toHaveText(['Carrot soup', 'Rice']);
      const again = restored.waitForEvent('filechooser');
      await restored.getByRole('button', { name: 'Import', exact: true }).click();
      await (await again).setFiles(file);
      await browserExpect(restored.locator('#backup-message')).toHaveText('Nothing new to add. All of those recipes are already here.');
      await restored.reload();
      await browserExpect(restored.locator('.recipe-row')).toHaveText(['Carrot soup', 'Rice']);
    } finally {
      await restoredContext.close();
    }

    await openDirectly(page, `${site.address}shopping-list/`);
    const picker = page.getByRole('group', { name: 'Recipes for this week', exact: true });
    await picker.getByRole('checkbox', { name: 'Carrot soup', exact: true }).check();
    await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
    const shopping = page.getByRole('region', { name: 'Your list', exact: true });
    await browserExpect(shopping.locator('li label')).toHaveText(['2 carrots', '1 onion']);
    await page.getByLabel('Item', { exact: true }).fill('Dish soap');
    await page.getByRole('button', { name: 'Add item', exact: true }).click();
    await shopping.getByRole('checkbox', { name: 'Dish soap', exact: true }).check();
    await page.reload();
    await browserExpect(shopping.locator('li label')).toHaveText(['2 carrots', '1 onion', 'Dish soap']);
    await browserExpect(shopping.getByRole('checkbox', { name: 'Dish soap', exact: true })).toBeChecked();
    await shopping.getByRole('button', { name: 'Remove 1 onion', exact: true }).click();
    await browserExpect(shopping.locator('li label')).toHaveText(['2 carrots', 'Dish soap']);
    await page.reload();
    await browserExpect(shopping.getByRole('checkbox', { name: '1 onion', exact: true })).toHaveCount(0);
    await browserExpect(shopping.locator('li label')).toHaveText(['2 carrots', 'Dish soap']);
    await browserExpect(shopping.getByRole('checkbox', { name: '2 carrots', exact: true })).not.toBeChecked();
    await browserExpect(shopping.getByRole('checkbox', { name: 'Dish soap', exact: true })).toBeChecked();
    await browserExpect(page.getByRole('link', { name: 'My recipes', exact: true })).toHaveAttribute('href', '../recipes/');
    await followLink(page.getByRole('link', { name: 'My recipes', exact: true }));
    expect(new URL(page.url()).pathname).toBe('/recipe-box/recipes/');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Carrot soup', 'Rice']);
    await followLink(page.getByRole('link', { name: 'Carrot soup', exact: true }));
    await browserExpect(page.locator('#view-ingredients li')).toHaveText(['2 carrots', '1 onion']);
    await browserExpect(page.locator('#view-steps li')).toHaveText(['Chop the vegetables.', 'Simmer until soft.']);
    await followLink(page.getByRole('link', { name: 'Home', exact: true }));
    expect(new URL(page.url()).pathname).toBe(prefix);
    await browserExpect(page.locator('#recipe-count')).toHaveText('2 recipes saved');
    expect(failures).toEqual([]);
  } finally {
    await context.close();
  }
}

it('production-phone: static /recipe-box/ pages load assets and recipe, backup and shopping controls work on a phone', async () => {
  await exerciseProduction({ width: 360, height: 740 });
}, 60_000);

it('repair-online-search: built phone recipes match ingredients despite capitals and extra spaces and show a plain no-match message', async () => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
  });
  const failures: string[] = [];
  try {
    const page = await context.newPage();
    watchLoads(page, failures);
    await openDirectly(page, `${site.address}recipes/`);
    await page.getByRole('button', { name: 'Add your first recipe', exact: true }).click();
    // The matching ingredient is absent from the name and has internal spaces.
    await page.getByLabel('Name', { exact: true }).fill('Family lunch');
    await page.getByLabel('Ingredients', { exact: true }).fill('250 g cherry   tomatoes\n1 tin beans');
    await page.getByLabel('Steps', { exact: true }).fill('Warm the beans.\nStir in the tomatoes.');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family lunch']);

    // A matching name alone must not qualify a recipe whose ingredients differ.
    await page.getByRole('button', { name: 'Add a recipe', exact: true }).click();
    await page.getByLabel('Name', { exact: true }).fill('Cherry tomatoes');
    await page.getByLabel('Ingredients', { exact: true }).fill('1 cup rice\n2 cups water');
    await page.getByLabel('Steps', { exact: true }).fill('Simmer the rice.');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.reload();
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family lunch', 'Cherry tomatoes']);

    const search = page.getByLabel('Find a recipe by an ingredient', { exact: true });
    await search.fill('cherry tomatoes');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family lunch']);
    await search.fill('  ChErRy    ToMaToEs  ');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family lunch']);
    await browserExpect(page.locator('#no-match')).toBeHidden();
    await followLink(page.getByRole('link', { name: 'Family lunch', exact: true }));
    await browserExpect(page.locator('#view-ingredients li')).toHaveText(['250 g cherry   tomatoes', '1 tin beans']);
    await browserExpect(page.locator('#view-steps li')).toHaveText(['Warm the beans.', 'Stir in the tomatoes.']);
    await followLink(page.getByRole('link', { name: 'Back', exact: true }));

    await search.fill('bananas');
    await browserExpect(page.locator('.recipe-row')).toHaveCount(0);
    await browserExpect(page.locator('p#no-match')).toBeVisible();
    await browserExpect(page.locator('p#no-match')).toHaveText('No recipes use that ingredient');
    await search.fill('   ');
    await browserExpect(page.locator('.recipe-row')).toHaveText(['Family lunch', 'Cherry tomatoes']);
    await browserExpect(page.locator('#no-match')).toBeHidden();
    expect(failures).toEqual([]);
  } finally {
    await context.close();
  }
}, 60_000);

it('repair-online-keeps-data: existing recipes and checked and unchecked shopping items survive built phone page visits and reloads', async () => {
  // Synthetic snapshots of the existing v1 format, independent of application
  // storage helpers so a changed key or shape cannot silently change the fixture.
  const recipes = [
    {
      id: 'test-courgette-stew', name: 'Test courgette stew',
      ingredients: ['2 courgettes', '1 cup lentils'],
      steps: ['Slice the courgettes.', 'Simmer with the lentils.'],
      updatedAt: 1_700_000_000_000,
    },
    {
      id: 'test-oat-porridge', name: 'Test oat porridge',
      ingredients: ['1 cup oats', '2 cups water'],
      steps: ['Combine oats and water.', 'Stir until thick.'],
      updatedAt: 1_700_000_001_000,
    },
  ];
  const items = [
    { text: '2 courgettes', checked: false },
    { text: '1 cup oats', checked: true },
    { text: 'Test dish cloth', checked: false },
  ];
  // Seed once before the first navigation. Reloads must read what the app kept;
  // an init script that resets storage on each navigation would hide data loss.
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
    storageState: {
      cookies: [],
      origins: [{
        origin: new URL(site.address).origin,
        localStorage: [
          { name: 'recipe-box:v1', value: JSON.stringify(recipes) },
          { name: 'recipe-box:shopping-list:v1', value: JSON.stringify(items) },
        ],
      }],
    },
  });
  const failures: string[] = [];
  try {
    const page = await context.newPage();
    watchLoads(page, failures);
    const shopping = page.getByRole('region', { name: 'Your list', exact: true });
    const expectShopping = async (): Promise<void> => {
      await browserExpect(page.locator('#shopping-count')).toHaveText('3 items');
      await browserExpect(shopping.locator('li label')).toHaveText(items.map((item) => item.text));
      for (const item of items) {
        await browserExpect(shopping.getByRole('checkbox', { name: item.text, exact: true }))
          .toBeChecked({ checked: item.checked });
      }
      expect(await page.evaluate(() => ({
        recipes: localStorage.getItem('recipe-box:v1'),
        shopping: localStorage.getItem('recipe-box:shopping-list:v1'),
      }))).toEqual({ recipes: JSON.stringify(recipes), shopping: JSON.stringify(items) });
    };
    await openDirectly(page, site.address);
    await browserExpect(page.locator('#recipe-count')).toHaveText('2 recipes saved');
    await page.reload();
    await browserExpect(page.locator('#recipe-count')).toHaveText('2 recipes saved');
    await openDirectly(page, `${site.address}shopping-list/`);
    await expectShopping();
    await page.reload();
    await expectShopping();

    await followLink(page.getByRole('link', { name: 'My recipes', exact: true }));
    await auditAssets(page);
    await browserExpect(page.locator('.recipe-row')).toHaveText(recipes.map((recipe) => recipe.name));
    await page.reload();
    await browserExpect(page.locator('.recipe-row')).toHaveText(recipes.map((recipe) => recipe.name));
    for (const recipe of recipes) {
      await followLink(page.getByRole('link', { name: recipe.name, exact: true }));
      const expectRecipe = async (): Promise<void> => {
        await browserExpect(page.locator('#view-name')).toHaveText(recipe.name);
        await browserExpect(page.locator('#view-ingredients li')).toHaveText(recipe.ingredients);
        await browserExpect(page.locator('#view-steps li')).toHaveText(recipe.steps);
      };
      await expectRecipe();
      await page.reload();
      await expectRecipe();
      await followLink(page.getByRole('link', { name: 'Back', exact: true }));
    }
    await followLink(page.getByRole('link', { name: 'Shopping list', exact: true }));
    await expectShopping();
    await page.reload();
    await expectShopping();
    // Also retain IDs, timestamps and the existing storage representation.
    expect(await page.evaluate(() => ({
      recipes: localStorage.getItem('recipe-box:v1'),
      shopping: localStorage.getItem('recipe-box:shopping-list:v1'),
    }))).toEqual({ recipes: JSON.stringify(recipes), shopping: JSON.stringify(items) });
    expect(failures).toEqual([]);
  } finally {
    await context.close();
  }
}, 60_000);

it('shopping-total-labels: built phone top shows Your list is empty, 1 item and 8 items', async () => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await openDirectly(page, `${site.address}shopping-list/`);
    const status = page.locator('.shopping-count');
    const count = status.locator('#shopping-count');
    await browserExpect(count).toHaveText('Your list is empty');
    await browserExpect(count).toBeVisible();
    // The same top status line carries both the empty and numeric wording.
    await browserExpect(status).toHaveAttribute('role', 'status');
    expect(await status.evaluate((element) => element.previousElementSibling?.tagName)).toBe('H1');
    await page.getByLabel('Item', { exact: true }).fill('Milk');
    await page.getByRole('button', { name: 'Add item', exact: true }).click();
    await browserExpect(count).toHaveText('1 item');
    for (const item of ['Soap', 'Eggs', 'Bread', 'Rice', 'Apples', 'Tea', 'Oats']) {
      await page.getByLabel('Item', { exact: true }).fill(item);
      await page.getByRole('button', { name: 'Add item', exact: true }).click();
    }
    await browserExpect(count).toHaveText('8 items');
    await page.reload();
    await browserExpect(count).toHaveText('8 items');
  } finally {
    await context.close();
  }
}, 60_000);

it('shopping-total-includes-ticks: built phone total stays unchanged when all items are ticked then unticked', async () => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await openDirectly(page, `${site.address}shopping-list/`);
    for (const item of ['Milk', 'Soap']) {
      await page.getByLabel('Item', { exact: true }).fill(item);
      await page.getByRole('button', { name: 'Add item', exact: true }).click();
    }
    const count = page.locator('#shopping-count');
    await browserExpect(count).toHaveText('2 items');
    for (const item of ['Milk', 'Soap']) {
      await page.getByRole('checkbox', { name: item, exact: true }).check();
      await browserExpect(count).toHaveText('2 items');
    }
    await page.reload();
    await browserExpect(count).toHaveText('2 items');
    for (const item of ['Milk', 'Soap']) {
      const checkbox = page.getByRole('checkbox', { name: item, exact: true });
      await browserExpect(checkbox).toBeChecked();
      await checkbox.uncheck();
      await browserExpect(count).toHaveText('2 items');
    }
    await page.reload();
    await browserExpect(count).toHaveText('2 items');
    for (const item of ['Milk', 'Soap']) {
      await browserExpect(page.getByRole('checkbox', { name: item, exact: true })).not.toBeChecked();
    }
  } finally {
    await context.close();
  }
}, 60_000);

it('shopping-total-updates: built phone total follows recipe and manual additions, removal, undo, clearing and reopening empty', async () => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
    storageState: {
      cookies: [],
      origins: [{
        origin: new URL(site.address).origin,
        localStorage: [{ name: 'recipe-box:v1', value: JSON.stringify([{
          id: 'soup', name: 'Soup', ingredients: ['2 carrots', '1 onion'],
          steps: ['Simmer.'], updatedAt: 1,
        }]) }],
      }],
    },
  });
  try {
    const page = await context.newPage();
    await openDirectly(page, `${site.address}shopping-list/`);
    const count = page.locator('#shopping-count');
    await browserExpect(count).toHaveText('Your list is empty');
    await page.getByRole('checkbox', { name: 'Soup', exact: true }).check();
    await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
    await browserExpect(count).toHaveText('2 items');
    await page.getByLabel('Item', { exact: true }).fill('Milk');
    await page.getByRole('button', { name: 'Add item', exact: true }).click();
    await browserExpect(count).toHaveText('3 items');
    await page.getByRole('button', { name: 'Remove 1 onion', exact: true }).click();
    await browserExpect(count).toHaveText('2 items');
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await browserExpect(count).toHaveText('3 items');
    await page.getByRole('button', { name: 'Remove 1 onion', exact: true }).click();
    await browserExpect(count).toHaveText('2 items');
    await page.getByRole('button', { name: 'Remove 2 carrots', exact: true }).click();
    await browserExpect(count).toHaveText('1 item');
    await page.getByRole('button', { name: 'Remove Milk', exact: true }).click();
    await browserExpect(count).toHaveText('Your list is empty');
    const afterRemoval = await context.newPage();
    await openDirectly(afterRemoval, `${site.address}shopping-list/`);
    await browserExpect(afterRemoval.locator('#shopping-count')).toHaveText('Your list is empty');
    await afterRemoval.close();
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await browserExpect(count).toHaveText('1 item');
    await page.reload();
    await browserExpect(count).toHaveText('1 item');
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 1 item from your list?');
    await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
    await browserExpect(count).toHaveText('Your list is empty');
    await browserExpect(page.locator('#shopping-items li')).toHaveCount(0);
    await page.reload();
    await browserExpect(count).toHaveText('Your list is empty');
    await page.close();
    const reopened = await context.newPage();
    await openDirectly(reopened, `${site.address}shopping-list/`);
    await browserExpect(reopened.locator('#shopping-count')).toHaveText('Your list is empty');
    await browserExpect(reopened.locator('#shopping-items li')).toHaveCount(0);
  } finally {
    await context.close();
  }
}, 60_000);

async function exerciseProductionHome(viewport: { width: number; height: number }): Promise<void> {
  const context = await browser.newContext({ viewport });
  const failures: string[] = [];
  try {
    const page = await context.newPage();
    watchLoads(page, failures);
    await exerciseHomeSearch(page, site.address, viewport);
    await auditAssets(page);
    expect(failures).toEqual([]);
  } finally {
    await context.close();
  }
}

it('home-search-phone: built home shows zero, one and twelve beside search, keeps totals while matching and refreshes after saved changes on a phone', async () => {
  await exerciseProductionHome({ width: 320, height: 740 });
}, 60_000);

it('home-search-desktop: built home shows zero, one and twelve beside search, keeps totals while matching and refreshes after saved changes on desktop', async () => {
  await exerciseProductionHome({ width: 1280, height: 800 });
}, 60_000);

it('production-desktop: static /recipe-box/ pages load assets and recipe, backup and shopping controls work on desktop', async () => {
  await exerciseProduction({ width: 1280, height: 900 });
}, 60_000);

it('production-upload-package: the reviewed publishing manifest supplies every generated page, module dependency and asset at the public root', async () => {
  expect([...upload.keys()].sort()).toEqual([...generated.keys()].sort());
  expect(upload.has(`${prefix}index.html`)).toBe(true);
  expect(upload.has(`${prefix}recipes/index.html`)).toBe(true);
  expect(upload.has(`${prefix}shopping-list/index.html`)).toBe(true);
  expect(dependencies.size).toBeGreaterThan(0);
  for (const dependency of dependencies) expect(upload.has(dependency)).toBe(true);
  for (const [path, bytes] of generated) {
    expect(path).not.toMatch(/\.(ts|tsx)$/);
    const response = await fetch(new URL(path, site.address));
    expect(response.status, path).toBe(200);
    expect(response.headers.get('content-type'), path).toBe(
      contentTypes[extname(path)] ?? 'application/octet-stream',
    );
    expect(Buffer.from(await response.arrayBuffer()).equals(bytes), path).toBe(true);
  }
});

it('production-missing-script: the static asset audit rejects a page with an omitted home module', async () => {
  const context = await browser.newContext();
  let broken: Awaited<ReturnType<typeof staticSite>> | undefined;
  try {
    const page = await context.newPage();
    await openDirectly(page, site.address);
    const script = await page.locator('script[type="module"][src]').first().getAttribute('src');
    if (!script) throw new Error('Expected a production module');
    const incomplete = new Map(upload);
    const missingPath = new URL(script, site.address).pathname;
    expect(incomplete.delete(missingPath)).toBe(true);
    broken = await staticSite(incomplete);
    const failures: string[] = [];
    watchLoads(page, failures);
    await page.goto(broken.address);
    await expect(auditAssets(page)).rejects.toThrow(/Production asset .* returned 404/);
    // Prove the same load monitor used by the working-page checks sees the
    // browser's missing module, as well as the explicit asset audit detecting it.
    expect(failures).toContain(`${new URL(missingPath, broken.address).href}: 404`);
    await browserExpect(page.locator('#recipe-count')).toHaveText('');
  } finally {
    await context.close();
    if (broken) await closeServer(broken.server);
  }
}, 30_000);
