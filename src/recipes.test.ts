import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  addRecipe,
  findRecipe,
  listMode,
  loadRecipes,
  parseLines,
  recipeCountText,
  recipeIdFromSearch,
  recipeLink,
  updateRecipe,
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

describe('home page recipe count', () => {
  it('home-count-words: says No recipes yet for zero, 1 recipe saved for one and N recipes saved for more', () => {
    expect(recipeCountText(0)).toBe('No recipes yet');
    expect(recipeCountText(1)).toBe('1 recipe saved');
    expect(recipeCountText(2)).toBe('2 recipes saved');
    expect(recipeCountText(12)).toBe('12 recipes saved');
  });

  it('home-count-reads-storage: counts the recipes read from storage', () => {
    const store = fakeStore();
    expect(recipeCountText(loadRecipes(store).length)).toBe('No recipes yet');
    addRecipe(store, { name: 'One', ingredients: [], steps: [] });
    expect(recipeCountText(loadRecipes(store).length)).toBe('1 recipe saved');
    addRecipe(store, { name: 'Two', ingredients: [], steps: [] });
    expect(recipeCountText(loadRecipes(store).length)).toBe('2 recipes saved');
  });
});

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

  it('edit-recipe-kept: an edited recipe keeps its change when the page is loaded again', () => {
    const store = fakeStore();
    addRecipe(store, { name: 'First', ingredients: ['a'], steps: ['one'] }, 1);
    const added = addRecipe(store, { name: 'Pancakes', ingredients: ['2 eggs'], steps: ['Mix'] }, 2);
    if (!added.ok) throw new Error('setup failed');

    const result = updateRecipe(
      store,
      added.recipe.id,
      { name: '  Thick pancakes ', ingredients: ['3 eggs', '', '1 cup flour'], steps: ['Mix', 'Fry'] },
      99,
    );
    expect(result.ok).toBe(true);

    // A new load, as after closing and reopening the browser.
    const reloaded = loadRecipes(fakeStore(store.data));
    expect(reloaded.map((r) => r.name)).toEqual(['First', 'Thick pancakes']);
    expect(reloaded[1]).toEqual({
      id: added.recipe.id,
      name: 'Thick pancakes',
      ingredients: ['3 eggs', '1 cup flour'],
      steps: ['Mix', 'Fry'],
      updatedAt: 99,
    });
    expect(reloaded[0]).toMatchObject({ name: 'First', ingredients: ['a'], steps: ['one'] });
  });

  it('refuses to update with an empty name or an unknown id and changes nothing', () => {
    const store = fakeStore();
    const added = addRecipe(store, { name: 'Soup', ingredients: ['water'], steps: ['Boil'] });
    if (!added.ok) throw new Error('setup failed');
    const before = store.data[STORAGE_KEY];
    const input = { name: 'x', ingredients: [], steps: [] };
    expect(updateRecipe(store, added.recipe.id, { ...input, name: '  ' })).toEqual({
      ok: false,
      error: 'name-empty',
    });
    expect(updateRecipe(store, 'no-such-id', input)).toEqual({ ok: false, error: 'not-found' });
    expect(store.data[STORAGE_KEY]).toBe(before);
  });

  it('reports a failed update when storage refuses', () => {
    const store = fakeStore();
    const added = addRecipe(store, { name: 'Soup', ingredients: [], steps: [] });
    if (!added.ok) throw new Error('setup failed');
    const full: KeyValueStore = {
      getItem: (key) => store.getItem(key),
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(updateRecipe(full, added.recipe.id, { name: 'New', ingredients: [], steps: [] })).toEqual({
      ok: false,
      error: 'storage-failed',
    });
    expect(loadRecipes(store)[0]?.name).toBe('Soup');
  });

  it('finds a recipe by id and reads the id from the page address', () => {
    const store = fakeStore();
    const added = addRecipe(store, { name: 'Soup', ingredients: [], steps: [] });
    if (!added.ok) throw new Error('setup failed');
    const recipes = loadRecipes(store);
    expect(findRecipe(recipes, added.recipe.id)?.name).toBe('Soup');
    expect(findRecipe(recipes, 'nope')).toBeUndefined();
    expect(recipeIdFromSearch('?id=abc')).toBe('abc');
    expect(recipeIdFromSearch(recipeLink('a b&c'))).toBe('a b&c');
    expect(recipeIdFromSearch('')).toBeNull();
    expect(recipeIdFromSearch('?id=')).toBeNull();
  });

  it('read-on-phone: the recipe view is built for a phone with big text and no pinch-zoom', () => {
    const html = readFileSync(new URL('../recipes/index.html', import.meta.url), 'utf8');
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

    // The viewport tag makes the page phone width, and zoom is never switched off.
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1" />');
    expect(html).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/);

    // The view has a name, ingredients, numbered steps, a Back and an Edit button.
    expect(html).toMatch(/<h2 id="view-name"/);
    expect(html).toMatch(/<ul id="view-ingredients"/);
    expect(html).toMatch(/<ol id="view-steps"/);
    expect(html).toMatch(/class="button back-button" href=".\/">Back</);
    expect(html).toMatch(/id="edit-recipe"[^>]*>Edit</);

    // Base text is 20px; steps are at least 22px (rem is the 20px base).
    const base = /html\s*\{[^}]*font-size:\s*(\d+)px/.exec(css);
    expect(Number(base?.[1])).toBeGreaterThanOrEqual(20);
    const steps = /\.steps\s*\{[^}]*font-size:\s*([\d.]+)rem/.exec(css);
    expect(Number(steps?.[1]) * Number(base?.[1])).toBeGreaterThanOrEqual(22);
    const ingredients = /\.ingredients,\s*\.steps\s*\{[^}]*font-size:\s*([\d.]+)rem/.exec(css);
    expect(Number(ingredients?.[1]) * Number(base?.[1])).toBeGreaterThanOrEqual(22);

    // Buttons and links are at least 48px to tap.
    expect(css).toMatch(/--touch:\s*48px/);
    expect(css).toMatch(/min-height:\s*var\(--touch\)/);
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
