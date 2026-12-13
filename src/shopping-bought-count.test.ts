import { chromium, expect as browserExpect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { STORAGE_KEY } from './recipes';
import { SHOPPING_STORAGE_KEY, type ShoppingItem } from './shopping-list';

const address = 'http://127.0.0.1:5188/';
const recipes = [
  { id: 'soup', name: 'Soup', ingredients: ['Carrots', 'Water'], steps: ['Cook'], updatedAt: 1 },
  { id: 'rice', name: 'Rice', ingredients: ['water', 'Rice'], steps: ['Boil'], updatedAt: 2 },
];
const mixedItems: ShoppingItem[] = [
  { text: 'Carrots', checked: true },
  { text: 'Water', checked: false },
  { text: 'Milk', checked: true },
  { text: 'Soap', checked: false },
];
let server: ViteDevServer;
let browser: Browser;

beforeAll(async () => {
  // Own this task's server; never connect to a preview or reuse a busy port.
  server = await createServer({
    configFile: false,
    server: { host: '127.0.0.1', port: 5188, strictPort: true },
  });
  await server.listen();
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
}, 60_000);

afterAll(async () => {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
});

async function phoneContext(items: ShoppingItem[] = []): Promise<BrowserContext> {
  return browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
    storageState: {
      cookies: [],
      origins: [{ origin: new URL(address).origin, localStorage: [
        { name: STORAGE_KEY, value: JSON.stringify(recipes) },
        { name: SHOPPING_STORAGE_KEY, value: JSON.stringify(items) },
        { name: 'recipe-box:last-export', value: 'unchanged' },
      ] }],
    },
  });
}

async function savedData(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => Object.fromEntries(
    Object.keys(localStorage).map((key) => [key, localStorage.getItem(key) ?? '']),
  ));
}

async function expectProgress(page: Page, bought: number, total: number): Promise<void> {
  await browserExpect(page.locator('#shopping-count')).toHaveText(
    total === 0 ? 'Your list is empty' : `${total} ${total === 1 ? 'item' : 'items'}`,
  );
  const progress = page.locator('#shopping-bought-count');
  if (total === 0) {
    await browserExpect(progress).toBeHidden();
    await browserExpect(progress).toBeEmpty();
    await browserExpect(page.locator('#shopping-empty')).toHaveText('Your list is empty. Pick recipes or add an item above.');
    await browserExpect(page.locator('#shopping-empty')).toBeVisible();
    await browserExpect(page.getByText('0 of 0 bought', { exact: true })).toHaveCount(0);
  } else {
    await browserExpect(progress).toBeVisible();
    await browserExpect(progress).toHaveText(`${bought} of ${total} bought`);
    await browserExpect(page.locator('#shopping-empty')).toBeHidden();
  }
}

async function expectItems(page: Page, items: ShoppingItem[]): Promise<void> {
  await browserExpect(page.locator('#shopping-items li label')).toHaveText(items.map((item) => item.text));
  for (const item of items) {
    await browserExpect(page.getByRole('checkbox', { name: item.text, exact: true }))
      .toBeChecked({ checked: item.checked });
  }
  await expectProgress(page, items.filter((item) => item.checked).length, items.length);
}

async function addOwnItem(page: Page, text: string): Promise<void> {
  await page.getByLabel('Item', { exact: true }).fill(text);
  await page.getByRole('button', { name: 'Add item', exact: true }).click();
}

async function addRecipe(page: Page, name: string): Promise<void> {
  await page.getByRole('checkbox', { name, exact: true }).check();
  await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
}

async function clearBought(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Clear bought items', exact: true }).click();
  await page.getByRole('button', { name: 'Remove bought items', exact: true }).click();
}

async function clearAll(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Clear list', exact: true }).click();
  await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
}

async function setStorageBlocked(page: Page, blocked: boolean): Promise<void> {
  await page.evaluate((shouldBlock) => {
    if (!document.body.dataset.storageHook) {
      const write = Storage.prototype.setItem;
      document.body.dataset.storageHook = 'true';
      Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
        if (document.body.dataset.storageBlocked === 'true') {
          throw new DOMException('Storage is blocked', 'QuotaExceededError');
        }
        write.call(this, key, value);
      };
    }
    document.body.dataset.storageBlocked = String(shouldBlock);
  }, blocked);
}

it('bought-count-labels', async () => {
  const fiveItems = ['Milk', 'Soap', 'Eggs', 'Rice', 'Water'].map((text) => ({ text, checked: false }));
  const context = await phoneContext(fiveItems);
  try {
    const page = await context.newPage();
    await page.goto(`${address}shopping-list/`);
    await expectProgress(page, 0, 5);
    const milk = page.getByRole('checkbox', { name: 'Milk', exact: true });
    // Ticks update bought controls without rendering rows: retain the DOM node and focus.
    const originalCheckbox = await milk.elementHandle();
    if (!originalCheckbox) throw new Error('Expected the Milk checkbox');
    await milk.focus();
    await milk.press('Space');
    await expectProgress(page, 1, 5);
    await browserExpect(milk).toBeFocused();
    expect(await originalCheckbox.evaluate((element) => element.isConnected && element === document.activeElement)).toBe(true);
    await page.getByRole('checkbox', { name: 'Soap', exact: true }).check();
    await expectProgress(page, 2, 5);
    for (const name of ['Eggs', 'Rice', 'Water']) {
      await page.getByRole('checkbox', { name, exact: true }).check();
    }
    await expectProgress(page, 5, 5);
    await page.reload();
    await expectItems(page, fiveItems.map((item) => ({ ...item, checked: true })));

    // At a typical phone width the label sits beside the total in the live status.
    const totalBox = await page.locator('#shopping-count').boundingBox();
    const progressBox = await page.locator('#shopping-bought-count').boundingBox();
    if (!totalBox || !progressBox) throw new Error('Expected both shopping counts');
    expect(Math.abs(totalBox.y - progressBox.y)).toBeLessThanOrEqual(1);
    expect(progressBox.x).toBeGreaterThanOrEqual(totalBox.x + totalBox.width);
    await browserExpect(page.locator('.shopping-count')).toHaveAttribute('role', 'status');
    const fontSize = await page.locator('#shopping-bought-count').evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(20);
    // Narrow phones can wrap naturally without clipping or horizontal scrolling.
    await page.setViewportSize({ width: 320, height: 740 });
    await expectProgress(page, 5, 5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const narrowBox = await page.locator('#shopping-bought-count').boundingBox();
    if (!narrowBox) throw new Error('Expected visible phone progress');
    expect(narrowBox.x).toBeGreaterThanOrEqual(0);
    expect(narrowBox.x + narrowBox.width).toBeLessThanOrEqual(320);

    await page.getByRole('button', { name: 'Clear bought items', exact: true }).click();
    let remainingBought = fiveItems.length;
    for (const item of fiveItems) {
      await page.getByRole('checkbox', { name: item.text, exact: true }).uncheck();
      remainingBought -= 1;
      await expectProgress(page, remainingBought, 5);
      if (remainingBought > 0) {
        await browserExpect(page.getByRole('checkbox', { name: item.text, exact: true })).toBeFocused();
        await browserExpect(page.locator('#clear-bought-question')).toHaveText(
          `Remove ${remainingBought} ${remainingBought === 1 ? 'item' : 'items'} ticked as bought?`,
        );
      }
    }
    await expectProgress(page, 0, 5);
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeHidden();
    await browserExpect(page.locator('#clear-bought-items')).toBeFocused();
    const saved = await savedData(page);
    await page.getByRole('button', { name: 'Clear bought items', exact: true }).click();
    await expectProgress(page, 0, 5);
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeHidden();
    expect(await savedData(page)).toEqual(saved);
  } finally {
    await context.close();
  }
}, 60_000);

it('bought-count-updates', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await page.goto(`${address}shopping-list/`);
    await addRecipe(page, 'Soup');
    await expectProgress(page, 0, 2);
    await addOwnItem(page, 'Milk');
    await expectProgress(page, 0, 3);
    await page.getByRole('checkbox', { name: 'Water', exact: true }).check();
    await expectProgress(page, 1, 3);
    await addOwnItem(page, '  WATER  ');
    await expectProgress(page, 1, 3);
    await addRecipe(page, 'Rice');
    await expectProgress(page, 1, 4);
    await addRecipe(page, 'Soup');
    await expectProgress(page, 1, 4);
    await page.getByRole('checkbox', { name: 'Milk', exact: true }).check();
    await expectProgress(page, 2, 4);
    await page.getByRole('checkbox', { name: 'Water', exact: true }).uncheck();
    await expectProgress(page, 1, 4);
    await browserExpect(page.getByRole('checkbox', { name: 'Water', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Remove Milk', exact: true }).click();
    await expectProgress(page, 0, 3);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectProgress(page, 1, 4);
    await browserExpect(page.getByRole('checkbox', { name: 'Milk', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Remove Carrots', exact: true }).click();
    await expectProgress(page, 1, 3);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectProgress(page, 1, 4);
    await page.reload();
    await expectProgress(page, 1, 4);
    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await page.goto(`${address}shopping-list/`);
    await expectProgress(page, 1, 4);

    const saved = await savedData(page);
    await page.getByRole('button', { name: 'Clear bought items', exact: true }).click();
    await expectProgress(page, 1, 4);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expectProgress(page, 1, 4);
    expect(await savedData(page)).toEqual(saved);
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await expectProgress(page, 1, 4);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expectProgress(page, 1, 4);
    expect(await savedData(page)).toEqual(saved);

    await clearBought(page);
    await expectProgress(page, 0, 3);
    await addOwnItem(page, 'mILK');
    await expectProgress(page, 0, 4);
    await addOwnItem(page, 'Bread');
    await expectProgress(page, 0, 5);
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectItems(page, [
      { text: 'Carrots', checked: false }, { text: 'Water', checked: false },
      { text: 'Milk', checked: true }, { text: 'Rice', checked: false }, { text: 'Bread', checked: false },
    ]);
    await browserExpect(page.getByRole('checkbox', { name: 'Milk', exact: true })).toBeFocused();
    await page.reload();
    await expectProgress(page, 1, 5);
    await clearBought(page);
    await expectProgress(page, 0, 4);
    await page.reload();
    await expectProgress(page, 0, 4);
    await clearAll(page);
    await expectProgress(page, 0, 0);
    await page.reload();
    await expectProgress(page, 0, 0);
  } finally {
    await context.close();
  }
}, 60_000);

it('bought-count-empty', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await page.goto(`${address}shopping-list/`);
    await expectProgress(page, 0, 0);
    await page.reload();
    await expectProgress(page, 0, 0);
    await addOwnItem(page, 'Milk');
    await expectProgress(page, 0, 1);
    await page.getByRole('button', { name: 'Remove Milk', exact: true }).click();
    await expectProgress(page, 0, 0);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectProgress(page, 0, 1);
    await page.getByRole('checkbox', { name: 'Milk', exact: true }).check();
    await expectProgress(page, 1, 1);
    await clearBought(page);
    await expectProgress(page, 0, 0);
    await browserExpect(page.locator('#clear-bought-items')).toBeHidden();
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectProgress(page, 1, 1);
    await clearAll(page);
    await expectProgress(page, 0, 0);
    await browserExpect(page.locator('#undo-remove')).toBeHidden();
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
    await page.reload();
    await expectProgress(page, 0, 0);
    await addOwnItem(page, 'Soap');
    await expectProgress(page, 0, 1);
    await page.getByRole('checkbox', { name: 'Soap', exact: true }).check();
    await clearBought(page);
    await expectProgress(page, 0, 0);
    await page.reload();
    await expectProgress(page, 0, 0);
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
  } finally {
    await context.close();
  }
}, 60_000);

it('bought-count-keeps-data', async () => {
  const context = await phoneContext(mixedItems);
  try {
    const page = await context.newPage();
    await page.goto(address);
    const initialSaved = await savedData(page);
    await page.goto(`${address}recipes/`);
    await page.goto(`${address}shopping-list/`);
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(initialSaved);
    await page.reload();
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(initialSaved);
    for (const name of ['Print shopping list', 'Clear bought items', 'Clear list', 'Add ingredients', 'Add item']) {
      const control = page.getByRole('button', { name, exact: true });
      await browserExpect(control).toBeVisible();
      const box = await control.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(48);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
    await page.evaluate(() => {
      window.print = () => { document.body.dataset.printed = 'true'; };
    });
    await page.getByRole('button', { name: 'Print shopping list', exact: true }).click();
    await browserExpect(page.locator('body')).toHaveAttribute('data-printed', 'true');
    expect(await savedData(page)).toEqual(initialSaved);

    // Both Undo snapshots must remain usable across every refused mutation.
    await page.getByRole('button', { name: 'Remove Milk', exact: true }).click();
    await expectProgress(page, 1, 3);
    await clearBought(page);
    await expectProgress(page, 0, 2);
    await page.getByRole('checkbox', { name: 'Water', exact: true }).check();
    await expectProgress(page, 1, 2);
    const unchanged = [{ text: 'Water', checked: true }, { text: 'Soap', checked: false }];
    const beforeFailure = await savedData(page);
    await setStorageBlocked(page, true);
    async function expectFailedSave(): Promise<void> {
      await expectItems(page, unchanged);
      expect(await savedData(page)).toEqual(beforeFailure);
      await browserExpect(page.locator('#shopping-error')).toContainText('The change could not be saved.');
      await browserExpect(page.locator('#undo-remove')).toBeVisible();
      await browserExpect(page.locator('#bought-recovery-message')).toContainText('1 group available to undo.');
    }
    // click() allows the app to roll the checkbox back after the refused save.
    await page.getByRole('checkbox', { name: 'Water', exact: true }).click();
    await expectFailedSave();
    await browserExpect(page.getByRole('checkbox', { name: 'Water', exact: true })).toBeFocused();
    await page.getByRole('checkbox', { name: 'Soap', exact: true }).click();
    await expectFailedSave();
    await browserExpect(page.getByRole('checkbox', { name: 'Soap', exact: true })).toBeFocused();
    await addOwnItem(page, 'Eggs');
    await expectFailedSave();
    await browserExpect(page.getByLabel('Item', { exact: true })).toHaveValue('Eggs');
    await addRecipe(page, 'Soup');
    await expectFailedSave();
    await browserExpect(page.getByRole('checkbox', { name: 'Soup', exact: true })).toBeChecked();
    await page.getByRole('button', { name: 'Remove Water', exact: true }).click();
    await expectFailedSave();
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectFailedSave();
    await clearBought(page);
    await expectFailedSave();
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeVisible();
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectFailedSave();
    await clearAll(page);
    await expectFailedSave();

    // Reopening sees the unchanged saved list; this visit keeps its recovery snapshots.
    const reopened = await context.newPage();
    try {
      await reopened.goto(`${address}shopping-list/`);
      await expectItems(reopened, unchanged);
      expect(await savedData(reopened)).toEqual(beforeFailure);
    } finally {
      await reopened.close();
    }

    await setStorageBlocked(page, false);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectProgress(page, 2, 3);
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    const restored = [
      { text: 'Carrots', checked: true }, { text: 'Water', checked: true },
      { text: 'Soap', checked: false }, { text: 'Milk', checked: true },
    ];
    await expectItems(page, restored);
    await browserExpect(page.locator('#shopping-error')).toBeEmpty();
    expect(await savedData(page)).toEqual({ ...initialSaved, [SHOPPING_STORAGE_KEY]: JSON.stringify(restored) });
    await page.reload();
    await expectItems(page, restored);
    expect(await savedData(page)).toEqual({ ...initialSaved, [SHOPPING_STORAGE_KEY]: JSON.stringify(restored) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally {
    await context.close();
  }
}, 60_000);
