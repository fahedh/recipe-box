import { chromium, expect as browserExpect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { STORAGE_KEY } from './recipes';
import { SHOPPING_STORAGE_KEY, type ShoppingItem } from './shopping-list';

const address = 'http://127.0.0.1:5187/';
const recipes = [{ id: 'soup', name: 'Soup', ingredients: ['Carrots', 'Water'], steps: ['Cook'], updatedAt: 1 }];
const mixedItems: ShoppingItem[] = [
  { text: 'Carrots', checked: true },
  { text: 'Water', checked: false },
  { text: 'Milk', checked: true },
  { text: 'Soap', checked: false },
];
let server: ViteDevServer;
let browser: Browser;

beforeAll(async () => {
  // Own a dedicated server, separate from preview and the other declared checks.
  server = await createServer({
    configFile: false,
    server: { host: '127.0.0.1', port: 5187, strictPort: true },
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

async function phoneContext(): Promise<BrowserContext> {
  return browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true,
    storageState: {
      cookies: [],
      origins: [{ origin: new URL(address).origin, localStorage: [
        { name: STORAGE_KEY, value: JSON.stringify(recipes) },
        { name: 'recipe-box:last-export', value: 'unchanged' },
      ] }],
    },
  });
}

async function addOwnItem(page: Page, text: string): Promise<void> {
  await page.getByLabel('Item', { exact: true }).fill(text);
  await page.getByRole('button', { name: 'Add item', exact: true }).click();
}

async function prepareMixedList(page: Page): Promise<void> {
  await page.goto(`${address}shopping-list/`);
  await page.getByRole('checkbox', { name: 'Soup', exact: true }).check();
  await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
  await addOwnItem(page, 'Milk');
  await addOwnItem(page, 'Soap');
  await page.getByRole('checkbox', { name: 'Carrots', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Milk', exact: true }).check();
  await addOwnItem(page, 'Temporary item');
  await page.getByRole('button', { name: 'Remove Temporary item', exact: true }).click();
  await browserExpect(page.getByRole('button', { name: 'Undo last removal', exact: true })).toBeVisible();
  await expectItems(page, mixedItems);
}

async function expectItems(page: Page, items: ShoppingItem[]): Promise<void> {
  await browserExpect(page.locator('#shopping-items li label')).toHaveText(items.map((item) => item.text));
  await browserExpect(page.locator('#shopping-count')).toHaveText(
    items.length === 0 ? 'Your list is empty' : `${items.length} ${items.length === 1 ? 'item' : 'items'}`,
  );
  for (const item of items) {
    await browserExpect(page.getByRole('checkbox', { name: item.text, exact: true }))
      .toBeChecked({ checked: item.checked });
  }
}

async function savedData(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => Object.fromEntries(
    Object.keys(localStorage).map((key) => [key, localStorage.getItem(key) ?? '']),
  ));
}

async function expectTouchTarget(page: Page, name: string): Promise<void> {
  const box = await page.getByRole('button', { name, exact: true }).boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(48);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
}

async function openBoughtConfirmation(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Clear bought items', exact: true }).click();
  await browserExpect(page.locator('#clear-bought-confirmation')).toBeVisible();
  await browserExpect(page.locator('#cancel-clear-bought')).toBeFocused();
}

async function clearBoughtItems(page: Page): Promise<void> {
  await openBoughtConfirmation(page);
  await page.getByRole('button', { name: 'Remove bought items', exact: true }).click();
}

async function setStorageBlocked(page: Page, blocked: boolean): Promise<void> {
  await page.evaluate((shouldBlock) => {
    if (!document.body.dataset.storageHook) {
      const write = Storage.prototype.setItem;
      document.body.dataset.storageWrites = '0';
      document.body.dataset.storageHook = 'true';
      Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
        document.body.dataset.storageWrites = String(Number(document.body.dataset.storageWrites) + 1);
        if (document.body.dataset.storageBlocked === 'true') {
          throw new DOMException('Storage is blocked', 'QuotaExceededError');
        }
        write.call(this, key, value);
      };
    }
    document.body.dataset.storageBlocked = String(shouldBlock);
  }, blocked);
}

it('bought-confirm-cancel', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    const saved = await savedData(page);
    await setStorageBlocked(page, false);
    await expectTouchTarget(page, 'Clear bought items');
    await openBoughtConfirmation(page);
    await browserExpect(page.locator('#clear-bought-question')).toHaveText('Remove 2 items ticked as bought?');
    await expectTouchTarget(page, 'Cancel');
    await expectTouchTarget(page, 'Remove bought items');
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeHidden();
    await browserExpect(page.locator('#clear-bought-items')).toBeFocused();
    await browserExpect(page.locator('#undo-remove')).toBeVisible();
    await browserExpect(page.locator('body')).toHaveAttribute('data-storage-writes', '0');
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);

    // A later cancelled clear must preserve both kinds of existing recovery.
    await clearBoughtItems(page);
    await page.getByRole('checkbox', { name: 'Water', exact: true }).check();
    const beforeCancel = await savedData(page);
    await openBoughtConfirmation(page);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    expect(await savedData(page)).toEqual(beforeCancel);
    await browserExpect(page.locator('#bought-recovery-message')).toContainText('1 group available to undo.');
    await browserExpect(page.locator('#undo-remove')).toBeVisible();

    // Live tick changes update the question and close it when no bought items remain.
    await openBoughtConfirmation(page);
    await page.getByRole('checkbox', { name: 'Water', exact: true }).uncheck();
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeHidden();
    await browserExpect(page.locator('#clear-bought-items')).toBeFocused();
    const noTicksSaved = await savedData(page);
    const writes = await page.locator('body').getAttribute('data-storage-writes');
    await page.getByRole('button', { name: 'Clear bought items', exact: true }).click();
    await browserExpect(page.locator('#shopping-message')).toHaveText('No bought items to clear. Tick items off as you shop.');
    await page.locator('#confirm-clear-bought').dispatchEvent('click');
    await expectItems(page, [mixedItems[1]!, mixedItems[3]!]);
    expect(await savedData(page)).toEqual(noTicksSaved);
    expect(await page.locator('body').getAttribute('data-storage-writes')).toBe(writes);
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectItems(page, mixedItems);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectItems(page, [...mixedItems, { text: 'Temporary item', checked: false }]);
    await page.reload();
    await expectItems(page, [...mixedItems, { text: 'Temporary item', checked: false }]);
  } finally {
    await context.close();
  }
}, 60_000);

it('bought-clear-saved', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    const saved = await savedData(page);
    await openBoughtConfirmation(page);
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);
    await page.getByRole('button', { name: 'Remove bought items', exact: true }).click();
    const remaining = [mixedItems[1]!, mixedItems[3]!];
    await expectItems(page, remaining);
    await browserExpect(page.locator('#shopping-empty')).toBeHidden();
    await browserExpect(page.locator('#undo-clear-bought')).toBeFocused();
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeHidden();
    expect(await savedData(page)).toEqual({ ...saved, [SHOPPING_STORAGE_KEY]: JSON.stringify(remaining) });
    await page.reload();
    await expectItems(page, remaining);
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
    await page.locator('#undo-clear-bought').dispatchEvent('click');
    await expectItems(page, remaining);

    await page.getByRole('checkbox', { name: 'Water', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Soap', exact: true }).check();
    await clearBoughtItems(page);
    await expectItems(page, []);
    await browserExpect(page.locator('#shopping-empty')).toBeVisible();
    await browserExpect(page.locator('#clear-bought-items')).toBeHidden();
    await browserExpect(page.locator('#undo-clear-bought')).toBeFocused();
    expect(await savedData(page)).toEqual({ ...saved, [SHOPPING_STORAGE_KEY]: '[]' });
    await page.reload();
    await expectItems(page, []);
    await browserExpect(page.locator('#shopping-empty')).toBeVisible();
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
    await page.locator('#clear-bought-items').dispatchEvent('click');
    await page.locator('#confirm-clear-bought').dispatchEvent('click');
    await expectItems(page, []);
    expect(await savedData(page)).toEqual({ ...saved, [SHOPPING_STORAGE_KEY]: '[]' });
  } finally {
    await context.close();
  }
}, 60_000);

it('bought-undo', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    await clearBoughtItems(page);
    await expectTouchTarget(page, 'Undo clear bought items');
    await addOwnItem(page, '  mILK  ');
    await addOwnItem(page, 'Eggs');
    await page.getByRole('button', { name: 'Remove Water', exact: true }).click();
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    const withEggs = [...mixedItems, { text: 'Eggs', checked: false }];
    await expectItems(page, withEggs);
    await browserExpect(page.getByRole('checkbox', { name: 'Carrots', exact: true })).toBeFocused();
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
    await page.locator('#undo-clear-bought').dispatchEvent('click');
    await expectItems(page, withEggs);

    // Repeated clears undo one group at a time; individual recovery stays separate.
    await clearBoughtItems(page);
    await page.getByRole('checkbox', { name: 'Soap', exact: true }).check();
    await clearBoughtItems(page);
    await browserExpect(page.locator('#bought-recovery-message')).toContainText('2 groups available to undo.');
    await page.getByRole('button', { name: 'Remove Water', exact: true }).click();
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectItems(page, [{ text: 'Soap', checked: true }, { text: 'Eggs', checked: false }]);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    const restored = withEggs.map((item) => item.text === 'Soap' ? { ...item, checked: true } : item);
    await expectItems(page, restored);

    // No surviving original neighbours: restored items still precede later additions.
    await page.getByRole('checkbox', { name: 'Water', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Eggs', exact: true }).check();
    await clearBoughtItems(page);
    await expectItems(page, []);
    await addOwnItem(page, 'Bread');
    await addOwnItem(page, 'eggs');
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    const allRestored = [...withEggs.map((item) => ({ ...item, checked: true })), { text: 'Bread', checked: false }];
    await expectItems(page, allRestored);
    expect(await savedData(page)).toHaveProperty(SHOPPING_STORAGE_KEY, JSON.stringify(allRestored));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    // Leaving ends group Undo, including a browser back/forward-cache return.
    await clearBoughtItems(page);
    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await page.goBack();
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
    await page.locator('#undo-clear-bought').dispatchEvent('click');
    await expectItems(page, [{ text: 'Bread', checked: false }]);
    await page.reload();
    await expectItems(page, [{ text: 'Bread', checked: false }]);
  } finally {
    await context.close();
  }
}, 60_000);

it('bought-save-safety', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    const initialSaved = await savedData(page);
    await clearBoughtItems(page);
    await page.getByRole('checkbox', { name: 'Water', exact: true }).check();
    const beforeFailure = await savedData(page);
    await setStorageBlocked(page, true);
    await openBoughtConfirmation(page);
    await page.getByRole('button', { name: 'Remove bought items', exact: true }).click();
    await browserExpect(page.getByRole('alert')).toHaveText(
      'The change could not be saved. The phone may be out of room or blocking storage. Please try again.',
    );
    await expectItems(page, [{ text: 'Water', checked: true }, { text: 'Soap', checked: false }]);
    expect(await savedData(page)).toEqual(beforeFailure);
    await browserExpect(page.locator('#clear-bought-confirmation')).toBeVisible();
    await browserExpect(page.locator('#bought-recovery-message')).toContainText('1 group available to undo.');
    await browserExpect(page.locator('#undo-remove')).toBeVisible();
    await setStorageBlocked(page, false);
    // Retry the same confirmation after storage becomes available, without reloading.
    await page.getByRole('button', { name: 'Remove bought items', exact: true }).click();
    await expectItems(page, [{ text: 'Soap', checked: false }]);
    // Empty errors are hidden by CSS and excluded from role lookups.
    await browserExpect(page.locator('#shopping-error')).toBeEmpty();
    await browserExpect(page.locator('#bought-recovery-message')).toContainText('2 groups available to undo.');

    const beforeUndo = await savedData(page);
    await setStorageBlocked(page, true);
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectItems(page, [{ text: 'Soap', checked: false }]);
    expect(await savedData(page)).toEqual(beforeUndo);
    await browserExpect(page.getByRole('alert')).toContainText('The change could not be saved.');
    await browserExpect(page.locator('#bought-recovery-message')).toContainText('2 groups available to undo.');
    await browserExpect(page.locator('#undo-remove')).toBeVisible();
    await setStorageBlocked(page, false);
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    await expectItems(page, [{ text: 'Water', checked: true }, { text: 'Soap', checked: false }]);
    await page.getByRole('button', { name: 'Undo clear bought items', exact: true }).click();
    const restored = mixedItems.map((item) => item.text === 'Water' ? { ...item, checked: true } : item);
    await expectItems(page, restored);
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectItems(page, [...restored, { text: 'Temporary item', checked: false }]);

    // Existing Clear list cancellation/failure retains both recoveries; success resets them.
    await page.getByRole('button', { name: 'Remove Temporary item', exact: true }).click();
    await clearBoughtItems(page);
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await browserExpect(page.locator('#bought-recovery')).toBeVisible();
    await browserExpect(page.locator('#undo-remove')).toBeVisible();
    const beforeClearAll = await savedData(page);
    await setStorageBlocked(page, true);
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
    await expectItems(page, [{ text: 'Soap', checked: false }]);
    expect(await savedData(page)).toEqual(beforeClearAll);
    await browserExpect(page.locator('#bought-recovery')).toBeVisible();
    await browserExpect(page.locator('#undo-remove')).toBeVisible();
    await setStorageBlocked(page, false);
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
    await expectItems(page, []);
    await browserExpect(page.locator('#bought-recovery')).toBeHidden();
    await browserExpect(page.locator('#undo-remove')).toBeHidden();
    await page.locator('#undo-clear-bought').dispatchEvent('click');
    await page.locator('#undo-remove').dispatchEvent('click');
    await expectItems(page, []);
    expect(await savedData(page)).toEqual({ ...initialSaved, [SHOPPING_STORAGE_KEY]: '[]' });
    await page.reload();
    await expectItems(page, []);
    expect(await savedData(page)).toEqual({ ...initialSaved, [SHOPPING_STORAGE_KEY]: '[]' });
  } finally {
    await context.close();
  }
}, 60_000);

it('clear-list-cancel: phone confirmation and cancellation write nothing and keep all items, tick states and removal undo', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    const saved = await savedData(page);
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      document.body.dataset.storageWrites = '0';
      Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
        document.body.dataset.storageWrites = String(Number(document.body.dataset.storageWrites) + 1);
        write.call(this, key, value);
      };
    });
    await expectTouchTarget(page, 'Clear list');
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await browserExpect(page.getByRole('group', { name: 'Confirm clearing your shopping list', exact: true })).toBeVisible();
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 4 items from your list?');
    await browserExpect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
    await expectTouchTarget(page, 'Cancel');
    await expectTouchTarget(page, 'Clear every item');
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);
    await browserExpect(page.locator('body')).toHaveAttribute('data-storage-writes', '0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await browserExpect(page.locator('#clear-list-confirmation')).toBeHidden();
    await browserExpect(page.getByRole('button', { name: 'Clear list', exact: true })).toBeFocused();
    await browserExpect(page.getByRole('button', { name: 'Undo last removal', exact: true })).toBeVisible();
    await browserExpect(page.locator('body')).toHaveAttribute('data-storage-writes', '0');
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);
    await page.reload();
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);
  } finally {
    await context.close();
  }
}, 60_000);

it('clear-list-confirm: phone clears ticked and unticked manual and recipe items, resets undo and stays empty after reload without changing recipes', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    const saved = await savedData(page);
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 4 items from your list?');
    await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
    await expectItems(page, []);
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
    await browserExpect(page.getByLabel('Item', { exact: true })).toBeFocused();
    await browserExpect(page.locator('#shopping-empty')).toBeVisible();
    await browserExpect(page.locator('#shopping-message')).toHaveText('Shopping list cleared.');
    await browserExpect(page.locator('#clear-list-confirmation')).toBeHidden();
    await browserExpect(page.locator('#undo-remove')).toBeHidden();
    // A stale event must not restore the item, even if undo was only hidden.
    await page.locator('#undo-remove').dispatchEvent('click');
    await expectItems(page, []);
    const expectedSaved = { ...saved, [SHOPPING_STORAGE_KEY]: '[]' };
    expect(await savedData(page)).toEqual(expectedSaved);
    await page.reload();
    await expectItems(page, []);
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
    await browserExpect(page.locator('#shopping-empty')).toBeVisible();
    await browserExpect(page.locator('#undo-remove')).toBeHidden();
    expect(await savedData(page)).toEqual(expectedSaved);
    await addOwnItem(page, 'New item');
    await browserExpect(page.getByRole('button', { name: 'Clear list', exact: true })).toBeVisible();
    await browserExpect(page.locator('#undo-remove')).toBeHidden();
    await browserExpect(page.locator('#shopping-items li label')).toHaveText(['New item']);
  } finally {
    await context.close();
  }
}, 60_000);

it('clear-list-blocked-storage: refused clearing preserves every item, tick state, count, recipes and removal undo and shows the save error', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await prepareMixedList(page);
    const saved = await savedData(page);
    await page.evaluate(() => {
      document.body.dataset.storageWrites = '0';
      Storage.prototype.setItem = () => {
        document.body.dataset.storageWrites = String(Number(document.body.dataset.storageWrites) + 1);
        throw new DOMException('Storage is blocked', 'QuotaExceededError');
      };
    });
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await browserExpect(page.locator('body')).toHaveAttribute('data-storage-writes', '0');
    await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
    await browserExpect(page.locator('body')).toHaveAttribute('data-storage-writes', '1');
    await browserExpect(page.getByRole('alert')).toHaveText(
      'The change could not be saved. The phone may be out of room or blocking storage. Please try again.',
    );
    await expectItems(page, mixedItems);
    await browserExpect(page.locator('#shopping-empty')).toBeHidden();
    await browserExpect(page.getByRole('button', { name: 'Clear list', exact: true })).toBeVisible();
    await browserExpect(page.locator('#shopping-message')).toBeEmpty();
    await browserExpect(page.getByRole('button', { name: 'Undo last removal', exact: true })).toBeVisible();
    expect(await savedData(page)).toEqual(saved);
    await page.reload();
    await expectItems(page, mixedItems);
    expect(await savedData(page)).toEqual(saved);
  } finally {
    await context.close();
  }
}, 60_000);

it('clear-list-visibility-count: phone hides clearing for empty lists and keeps the confirmation count current after adding, removing and undoing items', async () => {
  const context = await phoneContext();
  try {
    const page = await context.newPage();
    await page.goto(`${address}shopping-list/`);
    await expectItems(page, []);
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
    await browserExpect(page.locator('#clear-list-confirmation')).toBeHidden();
    await addOwnItem(page, 'Milk');
    await browserExpect(page.getByRole('button', { name: 'Clear list', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 1 item from your list?');
    await addOwnItem(page, 'Soap');
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 2 items from your list?');
    await page.getByRole('button', { name: 'Remove Soap', exact: true }).click();
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 1 item from your list?');
    await page.getByRole('button', { name: 'Remove Milk', exact: true }).click();
    await expectItems(page, []);
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
    await browserExpect(page.locator('#clear-list-confirmation')).toBeHidden();
    await page.getByRole('button', { name: 'Undo last removal', exact: true }).click();
    await expectItems(page, [{ text: 'Milk', checked: false }]);
    await browserExpect(page.getByRole('button', { name: 'Clear list', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Clear list', exact: true }).click();
    await browserExpect(page.locator('#clear-list-question')).toHaveText('Remove all 1 item from your list?');
    await page.getByRole('button', { name: 'Clear every item', exact: true }).click();
    await expectItems(page, []);
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
    await page.reload();
    await expectItems(page, []);
    await browserExpect(page.locator('#clear-shopping-list')).toBeHidden();
  } finally {
    await context.close();
  }
}, 60_000);
