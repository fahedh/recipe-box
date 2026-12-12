import { expect, it } from 'vitest';
import { addRecipe, loadRecipes, STORAGE_KEY, type KeyValueStore, type Recipe } from './recipes';
import {
  addRecipeIngredients,
  loadShoppingList,
  mergeItems,
  removeItem,
  saveShoppingList,
  SHOPPING_STORAGE_KEY,
  tickItem,
} from './shopping-list';

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => { data[key] = value; },
  };
}

const recipes: Recipe[] = [
  { id: 'soup', name: 'Soup', ingredients: ['  Red   lentils ', 'Water'], steps: ['Boil'], updatedAt: 1 },
  { id: 'rice', name: 'Rice', ingredients: ['water', '  RED lentils', 'Rice'], steps: ['Cook'], updatedAt: 2 },
  { id: 'cake', name: 'Cake', ingredients: ['Flour'], steps: ['Bake'], updatedAt: 3 },
];

it('pick-recipes-adds-ingredients: chosen recipes add their ingredients and keep existing items', () => {
  const store = fakeStore({ [STORAGE_KEY]: JSON.stringify(recipes) });
  const next = addRecipeIngredients(
    mergeItems([], ['Soap']), loadRecipes(store), ['soup', 'rice', 'missing'],
  );
  expect(saveShoppingList(store, next)).toBe(true);
  expect(loadShoppingList(fakeStore(store.data))).toEqual([
    { text: 'Soap', checked: false },
    { text: 'Red lentils', checked: false },
    { text: 'Water', checked: false },
    { text: 'Rice', checked: false },
  ]);
  // Picking recipes never edits their saved ingredients.
  expect(loadRecipes(store)).toEqual(recipes);
  expect(addRecipeIngredients(next, recipes, [])).toEqual(next);
});

it('add-own-items: milk and soap join the same saved list without blank or duplicate items', () => {
  const store = fakeStore();
  let items = addRecipeIngredients([], recipes, ['soup']);
  items = mergeItems(items, ['  Milk  ']);
  items = mergeItems(items, ['Soap', ' milk ', ' \t ']);
  expect(saveShoppingList(store, items)).toBe(true);
  expect(loadShoppingList(fakeStore(store.data)).map((item) => item.text)).toEqual([
    'Red lentils', 'Water', 'Milk', 'Soap',
  ]);
});

it('tick-remove-kept: ticks and removals survive loading the list again without changing recipes', () => {
  const store = fakeStore();
  addRecipe(store, { name: 'Tea', ingredients: ['Water', 'Tea bags'], steps: ['Brew'] });
  const savedRecipes = store.data[STORAGE_KEY];
  expect(saveShoppingList(store, mergeItems([], ['Milk', 'Soap', 'Tea bags']))).toBe(true);
  // Each action starts with a fresh load, just as another page visit does.
  expect(saveShoppingList(store, tickItem(loadShoppingList(store), ' milk ', true))).toBe(true);
  expect(saveShoppingList(store, removeItem(loadShoppingList(store), 'SOAP'))).toBe(true);
  const reopened = fakeStore(store.data);
  expect(loadShoppingList(reopened)).toEqual([
    { text: 'Milk', checked: true },
    { text: 'Tea bags', checked: false },
  ]);
  expect(saveShoppingList(reopened, tickItem(loadShoppingList(reopened), 'Milk', false))).toBe(true);
  expect(loadShoppingList(fakeStore(reopened.data))[0]?.checked).toBe(false);
  expect(reopened.data[STORAGE_KEY]).toBe(savedRecipes);
});

it('one-combined-list: several recipes and own items merge ignoring case and extra spaces', () => {
  const first = tickItem(mergeItems([], [' WATER ', 'Soap']), 'water', true);
  const before = structuredClone(first);
  const combined = mergeItems(addRecipeIngredients(first, recipes, ['soup', 'rice']), ['red\t LENTILS']);
  expect(combined).toEqual([
    { text: 'WATER', checked: true },
    { text: 'Soap', checked: false },
    { text: 'Red lentils', checked: false },
    { text: 'Rice', checked: false },
  ]);
  expect(addRecipeIngredients(combined, recipes, ['soup', 'rice'])).toEqual(combined);
  expect(first).toEqual(before);
  // Different quantities remain distinct: there is no unreliable unit conversion.
  expect(mergeItems([], ['1 cup flour', '2 cups flour'])).toHaveLength(2);
});

it('shopping storage tolerates missing or damaged data and keeps valid entries', () => {
  expect(loadShoppingList(fakeStore())).toEqual([]);
  expect(loadShoppingList(fakeStore({ [SHOPPING_STORAGE_KEY]: '{broken' }))).toEqual([]);
  expect(loadShoppingList(fakeStore({ [SHOPPING_STORAGE_KEY]: '{}' }))).toEqual([]);
  const store = fakeStore({ [SHOPPING_STORAGE_KEY]: JSON.stringify([
    null, 'text', { text: 2, checked: true }, { text: 'bad tick', checked: 'yes' },
    { text: '   ', checked: false }, { text: ' Red  lentils ', checked: true },
    { text: 'RED LENTILS', checked: false }, { text: 'Milk', checked: false },
  ]) });
  expect(loadShoppingList(store)).toEqual([
    { text: 'Red lentils', checked: true }, { text: 'Milk', checked: false },
  ]);
});

it('shopping storage reports blocked writes and leaves the saved list untouched', () => {
  const original = [{ text: 'Milk', checked: false }];
  const store = fakeStore();
  saveShoppingList(store, original);
  const blocked: KeyValueStore = {
    getItem: (key) => store.getItem(key),
    setItem: () => { throw new Error('full'); },
  };
  expect(saveShoppingList(blocked, tickItem(original, 'Milk', true))).toBe(false);
  expect(saveShoppingList(blocked, removeItem(original, 'Milk'))).toBe(false);
  expect(loadShoppingList(store)).toEqual(original);
  const unreadable: KeyValueStore = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
  };
  expect(loadShoppingList(unreadable)).toEqual([]);
  expect(saveShoppingList(unreadable, original)).toBe(false);
});
