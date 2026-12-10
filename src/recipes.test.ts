import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  addRecipe,
  listMode,
  loadRecipes,
  parseLines,
  type KeyValueStore,
} from './recipes';

/** A plain stand-in for localStorage. Reusing one fake after "reload" keeps its data, like a phone does. */
function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? (data[key] as string) : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('recipe storage', () => {
  it('add-recipe-kept: a saved recipe is still there when the page is loaded again', () => {
    const store = fakeStore();
    const result = addRecipe(store, {
      name: 'Pancakes',
      ingredients: ['2 eggs', '1 cup flour'],
      steps: ['Mix', 'Fry'],
    }, 1234);
    expect(result.ok).toBe(true);

    // A new load, as after closing and reopening the browser.
    const reloaded = loadRecipes(fakeStore(store.data));
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0]).toMatchObject({
      name: 'Pancakes',
      ingredients: ['2 eggs', '1 cup flour'],
      steps: ['Mix', 'Fry'],
      updatedAt: 1234,
    });
    expect(typeof reloaded[0]?.id).toBe('string');
    expect(store.data[STORAGE_KEY]).toBeDefined();
  });

  it('empty-first-visit: with nothing saved the list is empty and shows the empty state', () => {
    const recipes = loadRecipes(fakeStore());
    expect(recipes).toEqual([]);
    expect(listMode(recipes)).toBe('empty');
  });

  it('shows the list once a recipe exists', () => {
    const store = fakeStore();
    addRecipe(store, { name: 'Soup', ingredients: [], steps: [] });
    expect(listMode(loadRecipes(store))).toBe('list');
  });

  it('keeps earlier recipes when another is added', () => {
    const store = fakeStore();
    addRecipe(store, { name: 'One', ingredients: [], steps: [] });
    addRecipe(store, { name: 'Two', ingredients: [], steps: [] });
    expect(loadRecipes(store).map((r) => r.name)).toEqual(['One', 'Two']);
  });

  it('refuses an empty name and saves nothing', () => {
    const store = fakeStore();
    const result = addRecipe(store, { name: '   ', ingredients: ['x'], steps: ['y'] });
    expect(result).toEqual({ ok: false, error: 'name-empty' });
    expect(store.data[STORAGE_KEY]).toBeUndefined();
  });

  it('trims the name and drops blank ingredient and step lines', () => {
    const store = fakeStore();
    addRecipe(store, {
      name: '  Tea  ',
      ingredients: parseLines('water\n\n  tea bag  \n   \n'),
      steps: parseLines('Boil\r\n\r\nPour'),
    });
    expect(loadRecipes(store)[0]).toMatchObject({
      name: 'Tea',
      ingredients: ['water', 'tea bag'],
      steps: ['Boil', 'Pour'],
    });
  });

  it('gives an empty list for corrupt data instead of throwing', () => {
    expect(loadRecipes(fakeStore({ [STORAGE_KEY]: '{not json' }))).toEqual([]);
    expect(loadRecipes(fakeStore({ [STORAGE_KEY]: '{"a":1}' }))).toEqual([]);
    expect(loadRecipes(fakeStore({ [STORAGE_KEY]: '' }))).toEqual([]);
  });

  it('skips broken entries but keeps good ones', () => {
    const good = { id: 'a', name: 'Good', ingredients: ['x'], steps: ['y'], updatedAt: 1 };
    const raw = JSON.stringify([good, { id: 'b', name: 5 }, null, 'text']);
    expect(loadRecipes(fakeStore({ [STORAGE_KEY]: raw }))).toEqual([good]);
  });

  it('survives storage that throws', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadRecipes(broken)).toEqual([]);
    expect(addRecipe(broken, { name: 'Cake', ingredients: [], steps: [] })).toEqual({
      ok: false,
      error: 'storage-failed',
    });
  });
});
