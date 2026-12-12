import { describe, expect, it } from 'vitest';
import type { KeyValueStore, Recipe } from './recipes';
import {
  addRecipeIngredients,
  loadShoppingList,
  mergeItems,
  removeItem,
  saveShoppingList,
  shoppingCountText,
  tickItem,
  type ShoppingItem,
} from './shopping-list';

function fakeStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const recipes: Recipe[] = [
  { id: 'soup', name: 'Soup', ingredients: ['Red lentils', 'Water'], steps: ['Boil'], updatedAt: 1 },
  { id: 'rice', name: 'Rice', ingredients: ['water', 'Rice'], steps: ['Cook'], updatedAt: 2 },
];

/** The words the page shows for the list as it is saved now (what a reload would show). */
function shownAfterReload(store: KeyValueStore): string {
  return shoppingCountText(loadShoppingList(store).length);
}

describe('shopping list count words', () => {
  it('shopping-count-words: 0 items, 1 item and N items', () => {
    expect(shoppingCountText(0)).toBe('0 items');
    expect(shoppingCountText(1)).toBe('1 item');
    expect(shoppingCountText(2)).toBe('2 items');
    expect(shoppingCountText(12)).toBe('12 items');
  });

  it('shopping-count-additions: recipes and own items raise the count, duplicates do not', () => {
    const store = fakeStore();
    let items: ShoppingItem[] = [];
    expect(shoppingCountText(items.length)).toBe('0 items');
    items = mergeItems(items, ['Milk']);
    expect(shoppingCountText(items.length)).toBe('1 item');
    items = addRecipeIngredients(items, recipes, ['soup', 'rice']);
    // Milk + Red lentils + Water + Rice; "water" matches the existing Water.
    expect(shoppingCountText(items.length)).toBe('4 items');
    items = mergeItems(items, [' MILK ']);
    expect(shoppingCountText(items.length)).toBe('4 items');
    items = addRecipeIngredients(items, recipes, ['soup']);
    expect(shoppingCountText(items.length)).toBe('4 items');
    expect(saveShoppingList(store, items)).toBe(true);
    expect(shownAfterReload(store)).toBe('4 items');
  });

  it('shopping-count-tick-remove-undo: ticking keeps the count, removing lowers it, Undo restores it', () => {
    const store = fakeStore();
    let items = mergeItems([], ['Milk', 'Soap', 'Eggs']);
    items = tickItem(items, 'milk', true);
    expect(shoppingCountText(items.length)).toBe('3 items');
    items = tickItem(items, 'milk', false);
    expect(shoppingCountText(items.length)).toBe('3 items');
    items = tickItem(items, 'milk', true);
    const removedItem = items.find((item) => item.text === 'Soap');
    items = removeItem(items, 'Soap');
    expect(shoppingCountText(items.length)).toBe('2 items');
    // Undo puts the removed item back, as the page does.
    if (removedItem) items = [...items.slice(0, 1), removedItem, ...items.slice(1)];
    expect(shoppingCountText(items.length)).toBe('3 items');
    items = removeItem(removeItem(removeItem(items, 'Milk'), 'Soap'), 'Eggs');
    expect(shoppingCountText(items.length)).toBe('0 items');
    expect(saveShoppingList(store, items)).toBe(true);
    expect(shownAfterReload(store)).toBe('0 items');
  });

  it('shopping-count-ticked-and-reload: ticked items still count after a reload', () => {
    const store = fakeStore();
    saveShoppingList(store, tickItem(mergeItems([], ['Milk', 'Soap']), 'Milk', true));
    expect(shownAfterReload(store)).toBe('2 items');
  });

  it('shopping-count-failed-save: a blocked save leaves the saved list, and so the count, unchanged', () => {
    const store = fakeStore();
    saveShoppingList(store, mergeItems([], ['Milk']));
    const blocked: KeyValueStore = {
      getItem: (key) => store.getItem(key),
      setItem: () => {
        throw new Error('full');
      },
    };
    const before = loadShoppingList(blocked);
    expect(saveShoppingList(blocked, mergeItems(before, ['Soap']))).toBe(false);
    expect(shoppingCountText(loadShoppingList(blocked).length)).toBe('1 item');
    expect(saveShoppingList(blocked, removeItem(before, 'Milk'))).toBe(false);
    expect(shownAfterReload(blocked)).toBe('1 item');
  });
});
