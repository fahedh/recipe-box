import { chromium, expect as browserExpect, type Browser } from '@playwright/test';
import { createServer } from 'vite';
import { expect, it } from 'vitest';
import { SHOPPING_STORAGE_KEY } from './shopping-list';
import { STORAGE_KEY } from './recipes';

it('print-shopping-list: phone and desktop print the current monochrome list without changing saved items or ticks', async () => {
  // Own this server, on a different port from the PC's preview. Never reuse a server.
  const server = await createServer({
    configFile: false,
    server: { host: '127.0.0.1', port: 5174, strictPort: true },
  });
  let browser: Browser | undefined;
  try {
    await server.listen();
    // Use an installed browser; do not add a browser download to npm ci/check.
    browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
    const longItem = `Wholemeal bread with seeds and oats for the whole week ${'long-item-'.repeat(24)}`;
    const items = [
      { text: 'Milk', checked: true },
      { text: longItem, checked: false },
      ...Array.from({ length: 65 }, (_, index) => ({ text: `Store item ${index + 1}`, checked: false })),
      { text: 'Temporary item', checked: false },
    ];
    const recipes = [{ id: 'soup', name: 'Soup', ingredients: ['Carrots'], steps: ['Cook'], updatedAt: 1 }];

    for (const viewport of [{ width: 360, height: 740 }, { width: 1280, height: 900 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:5174/shopping-list/');
      await page.evaluate(({ items, recipes, shoppingKey, recipesKey }) => {
        localStorage.setItem(shoppingKey, JSON.stringify(items));
        localStorage.setItem(recipesKey, JSON.stringify(recipes));
      }, { items, recipes, shoppingKey: SHOPPING_STORAGE_KEY, recipesKey: STORAGE_KEY });
      await page.reload();

      // Keep the accepted controls working and exercise a live change of tick state.
      await page.getByRole('checkbox', { name: 'Soup', exact: true }).check();
      await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
      await page.getByLabel('Item', { exact: true }).fill('Soap');
      await page.getByRole('button', { name: 'Add item', exact: true }).click();
      await page.getByRole('checkbox', { name: longItem, exact: true }).check();
      await page.getByRole('button', { name: 'Remove Temporary item', exact: true }).click();
      await page.getByRole('button', { name: 'Add item', exact: true }).click();
      await browserExpect(page.getByRole('alert')).toContainText('Please type an item');
      const expectedItems = items.filter((item) => item.text !== 'Temporary item').map((item) => (
        item.text === longItem ? { ...item, checked: true } : item
      )).concat([{ text: 'Carrots', checked: false }, { text: 'Soap', checked: false }]);
      const saved = await page.evaluate(() => ({ ...localStorage }));
      expect(JSON.parse(saved[SHOPPING_STORAGE_KEY] ?? '[]')).toEqual(expectedItems);

      const print = page.getByRole('button', { name: 'Print shopping list', exact: true });
      await browserExpect(print).toBeVisible();
      const box = await print.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(48);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
      if (viewport.width === 1280) {
        const headingBox = await page.locator('#list-heading').boundingBox();
        expect(headingBox).not.toBeNull();
        expect(Math.abs((headingBox?.y ?? 0) + (headingBox?.height ?? 0) / 2 -
          ((box?.y ?? 0) + (box?.height ?? 0) / 2))).toBeLessThan(2);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

      // Verify the real button calls window.print without opening a native print job.
      // Chromium can leave that job active and reject the separate page.pdf below.
      // Print-media assertions and PDF generation exercise the actual print layout.
      await page.evaluate(() => {
        window.print = () => {
          document.body.dataset.printCalls = String(Number(document.body.dataset.printCalls ?? 0) + 1);
        };
      });
      await print.click();
      await browserExpect(page.locator('body')).toHaveAttribute('data-print-calls', '1');
      expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(saved);

      // Simulate dismissal without producing output; the click must not edit state.
      await page.evaluate(() => {
        window.print = () => { document.body.dataset.printDismissed = 'true'; };
      });
      await print.click();
      await browserExpect(page.locator('body')).toHaveAttribute('data-print-dismissed', 'true');
      expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(saved);

      await page.emulateMedia({ media: 'print' });
      await browserExpect(page.getByRole('heading', { name: 'Shopping list', exact: true })).toBeVisible();
      for (const selector of [
        '#recipe-picker-form', '#own-item-form', 'nav', '#shopping-error', '#shopping-message',
        '#shopping-empty', '.shopping-list-header', '#undo-remove', '.shopping-row button', '.shopping-row input',
      ]) {
        for (const element of await page.locator(selector).all()) {
          await browserExpect(element).toBeHidden();
        }
      }
      const texts = page.locator('#shopping-items .check-row span');
      expect(await texts.allTextContents()).toEqual(expectedItems.map((item) => item.text));
      const printedRows = await texts.evaluateAll((elements) => elements.map((element) => ({
        marker: getComputedStyle(element, '::before').content,
        color: getComputedStyle(element).color,
        width: element.getBoundingClientRect().width,
        scrollWidth: element.scrollWidth,
        height: element.getBoundingClientRect().height,
      })));
      expect(printedRows.map((row) => row.marker)).toEqual(expectedItems.map((item) => item.checked ? '"[x]"' : '"[ ]"'));
      expect(printedRows.every((row) => row.color === 'rgb(0, 0, 0)' && row.scrollWidth <= Math.ceil(row.width))).toBe(true);
      expect(printedRows[1]?.height ?? 0).toBeGreaterThan(printedRows[0]?.height ?? 0);
      expect(await page.locator('.shopping-items').evaluate((element) => getComputedStyle(element).display)).toBe('block');
      expect(await page.locator('.shopping-row').first().evaluate((element) => getComputedStyle(element).breakInside)).toBe('avoid');
      const visibleText = await page.locator('body').innerText();
      expect(visibleText).not.toMatch(/Pick recipes|Add your own|Tick items|Remove|Undo|Print shopping list|Home|Recipes|ticked off|removed/);
      expect(visibleText).toContain('Store item 65');
      const pdf = await page.pdf({ format: 'A4' });
      expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0).toBeGreaterThan(1);

      // Returning from print, including a cancelled/dismissed dialog, needs no app action.
      await page.emulateMedia({ media: 'screen' });
      await browserExpect(print).toBeVisible();
      await browserExpect(page.getByRole('button', { name: 'Undo last removal', exact: true })).toBeVisible();
      await browserExpect(page.getByRole('checkbox', { name: longItem, exact: true })).toBeChecked();
      expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(saved);
      await page.reload();
      expect(await page.locator('#shopping-items .check-row span').allTextContents()).toEqual(expectedItems.map((item) => item.text));
      await browserExpect(page.getByRole('checkbox', { name: 'Milk', exact: true })).toBeChecked();
      await browserExpect(page.getByRole('checkbox', { name: longItem, exact: true })).toBeChecked();
      expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(saved);
      await context.close();
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}, 60_000);
