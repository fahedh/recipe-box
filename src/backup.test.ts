import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  EXPORT_FILE_NAME,
  EXPORT_VERSION,
  buildExport,
  finishExport,
  importRecipes,
  importSummary,
  mergeRecipes,
  parseExport,
  prepareExport,
} from './backup';
import {
  CHANGED_KEY,
  STORAGE_KEY,
  addRecipe,
  deleteRecipe,
  hasChangedSinceExport,
  loadRecipes,
  shouldShowReminder,
  updateRecipe,
  type KeyValueStore,
  type Recipe,
} from './recipes';

/** A plain stand-in for localStorage. */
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

function recipe(id: string, name: string, updatedAt = 1): Recipe {
  return { id, name, ingredients: ['one'], steps: ['two'], updatedAt };
}

function seeded(...recipes: Recipe[]): ReturnType<typeof fakeStore> {
  return fakeStore({ [STORAGE_KEY]: JSON.stringify(recipes) });
}

describe('export and import', () => {
  it('export-file: export gives one versioned file with all saved recipes', () => {
    const store = seeded(recipe('a', 'Pancakes'), recipe('b', 'Soup', 5));
    const result = prepareExport(store, Date.UTC(2026, 0, 2));
    if (!result.ok) throw new Error('export failed');
    expect(result.count).toBe(2);
    expect(EXPORT_FILE_NAME).toBe('recipe-box-export.json');

    const file = JSON.parse(result.text) as ReturnType<typeof buildExport>;
    expect(file.app).toBe('recipe-box');
    expect(file.version).toBe(EXPORT_VERSION);
    expect(file.exportedAt).toBe('2026-01-02T00:00:00.000Z');
    expect(file.recipes).toEqual([recipe('a', 'Pancakes'), recipe('b', 'Soup', 5)]);

    // The saved recipes are untouched, and the file can be read straight back.
    expect(loadRecipes(store)).toHaveLength(2);
    expect(parseExport(result.text)).toEqual({ ok: true, recipes: file.recipes });
  });

  it('refuses to export when there are no recipes', () => {
    expect(prepareExport(fakeStore())).toEqual({ ok: false, error: 'nothing-to-export' });
  });

  it('import-file: importing an export brings the recipes back and importing twice does not duplicate', () => {
    const source = seeded(recipe('a', 'Pancakes'), recipe('b', 'Soup'));
    const exported = prepareExport(source);
    if (!exported.ok) throw new Error('export failed');

    // A new, empty browser.
    const empty = fakeStore();
    const first = importRecipes(empty, exported.text);
    expect(first).toEqual({ ok: true, added: 2, updated: 0, total: 2 });
    expect(loadRecipes(empty).map((r) => r.name)).toEqual(['Pancakes', 'Soup']);

    // The same file again changes nothing.
    const second = importRecipes(empty, exported.text);
    expect(second).toEqual({ ok: true, added: 0, updated: 0, total: 2 });
    expect(loadRecipes(empty)).toHaveLength(2);

    // Recipes already there stay, and only the missing ones come in.
    const partial = seeded(recipe('b', 'Soup'), recipe('c', 'Salad'));
    importRecipes(partial, exported.text);
    expect(loadRecipes(partial).map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });

  it('merges by id: the newer copy wins and a repeated id in the file is not duplicated', () => {
    const existing = [recipe('a', 'Old name', 1), recipe('b', 'Kept here', 9)];
    const incoming = [recipe('a', 'New name', 2), recipe('b', 'Older in file', 3), recipe('c', 'C', 1), recipe('c', 'C again', 1)];
    const merged = mergeRecipes(existing, incoming);
    expect(merged.recipes.map((r) => r.name)).toEqual(['New name', 'Kept here', 'C']);
    expect(merged).toMatchObject({ added: 1, updated: 1 });
  });

  it('refuses a wrong or corrupt file and changes nothing', () => {
    const store = seeded(recipe('a', 'Pancakes'));
    store.setItem(CHANGED_KEY, '0');
    const before = { ...store.data };
    const exported = prepareExport(store);
    if (!exported.ok) throw new Error('setup failed');
    const good = JSON.parse(exported.text) as Record<string, unknown>;

    const bad: Record<string, string> = {
      'not-json': '{oops',
      'wrong-file': JSON.stringify([recipe('x', 'Bare list')]),
      'wrong-app': JSON.stringify({ app: 'other', version: 1, recipes: [] }),
      'newer-version': JSON.stringify({ ...good, version: EXPORT_VERSION + 1 }),
      'broken-recipes': JSON.stringify({ ...good, recipes: [recipe('x', 'Fine'), { id: 'y', name: 7 }] }),
      'no-recipes-list': JSON.stringify({ ...good, recipes: 'soup' }),
      empty: '',
      null: 'null',
    };
    for (const [label, text] of Object.entries(bad)) {
      const result = importRecipes(store, text);
      expect(result.ok, label).toBe(false);
      expect(store.data, label).toEqual(before);
    }
    expect(importRecipes(store, '{oops')).toEqual({ ok: false, error: 'not-json' });
    expect(importRecipes(store, bad['newer-version'] as string)).toEqual({ ok: false, error: 'newer-version' });
    expect(importRecipes(store, bad['broken-recipes'] as string)).toEqual({ ok: false, error: 'broken-recipes' });
  });

  it('reports a failed import when storage refuses and changes nothing', () => {
    const source = seeded(recipe('a', 'Pancakes'));
    const exported = prepareExport(source);
    if (!exported.ok) throw new Error('export failed');
    const full: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(importRecipes(full, exported.text)).toEqual({ ok: false, error: 'storage-failed' });
  });

  it('writes plain sentences about what an import did', () => {
    expect(importSummary({ added: 0, updated: 0 })).toMatch(/already here/);
    expect(importSummary({ added: 1, updated: 0 })).toBe('Done: 1 recipe added.');
    expect(importSummary({ added: 3, updated: 2 })).toBe('Done: 3 recipes added and 2 recipes updated.');
  });
});

describe('changed since last export', () => {
  it('export-reminder: the reminder shows after a change and goes away after exporting', () => {
    const store = fakeStore();
    // Nothing yet: no marker, no recipes, no reminder.
    expect(shouldShowReminder(store, loadRecipes(store))).toBe(false);

    // Adding a recipe sets the marker.
    const added = addRecipe(store, { name: 'Pancakes', ingredients: [], steps: [] });
    if (!added.ok) throw new Error('setup failed');
    expect(hasChangedSinceExport(store)).toBe(true);
    expect(shouldShowReminder(store, loadRecipes(store))).toBe(true);

    // Exporting clears it.
    const exported = prepareExport(store);
    expect(exported.ok).toBe(true);
    expect(shouldShowReminder(store, loadRecipes(store))).toBe(true); // still set until the file is handed over
    finishExport(store);
    expect(hasChangedSinceExport(store)).toBe(false);
    expect(shouldShowReminder(store, loadRecipes(store))).toBe(false);

    // Editing sets it again.
    updateRecipe(store, added.recipe.id, { name: 'Thick pancakes', ingredients: [], steps: [] });
    expect(shouldShowReminder(store, loadRecipes(store))).toBe(true);
    finishExport(store);

    // Importing something new sets it; importing nothing new does not.
    const file = prepareExport(seeded(recipe('z', 'Zucchini')));
    if (!file.ok) throw new Error('export failed');
    importRecipes(store, file.text);
    expect(hasChangedSinceExport(store)).toBe(true);
    finishExport(store);
    importRecipes(store, file.text);
    expect(hasChangedSinceExport(store)).toBe(false);

    // Deleting sets it too.
    expect(deleteRecipe(store, 'z').ok).toBe(true);
    expect(hasChangedSinceExport(store)).toBe(true);

    // With no recipes left there is nothing to remind about.
    deleteRecipe(store, added.recipe.id);
    expect(loadRecipes(store)).toEqual([]);
    expect(hasChangedSinceExport(store)).toBe(true);
    expect(shouldShowReminder(store, loadRecipes(store))).toBe(false);
  });

  it('keeps working when the browser blocks storage', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(hasChangedSinceExport(broken)).toBe(false);
    expect(() => {
      finishExport(broken);
    }).not.toThrow();
  });
});

describe('deleting a recipe', () => {
  it('confirm-delete: deleting asks first, cancelling keeps the recipe and confirming removes it', () => {
    const html = readFileSync(new URL('../recipes/index.html', import.meta.url), 'utf8');
    const page = readFileSync(new URL('./recipes-page.ts', import.meta.url), 'utf8');

    // The Delete button on the recipe only opens a question with big Delete and Cancel buttons.
    expect(html).toMatch(/id="delete-recipe"[^>]*>Delete recipe</);
    expect(html).toMatch(/<section id="confirm-view"[^>]*hidden/);
    expect(html).toMatch(/id="confirm-delete" class="big-button danger-button">Delete</);
    expect(html).toMatch(/id="cancel-delete" class="big-button">Cancel</);
    const askHandler = /must<HTMLButtonElement>\('delete-recipe'\)[\s\S]*?\n\}\);/.exec(page)?.[0] ?? '';
    expect(askHandler).toContain('showOnly(confirmView)');
    expect(askHandler).not.toContain('deleteRecipe(');
    const cancelHandler = /must<HTMLButtonElement>\('cancel-delete'\)[\s\S]*?\n\}\);/.exec(page)?.[0] ?? '';
    expect(cancelHandler).not.toContain('deleteRecipe(');

    // Cancelling never calls delete, so the recipe stays.
    const store = seeded(recipe('a', 'Pancakes'), recipe('b', 'Soup'));
    expect(loadRecipes(store).map((r) => r.id)).toEqual(['a', 'b']);

    // Confirming removes just that recipe, and an unknown id removes nothing.
    expect(deleteRecipe(store, 'nope')).toEqual({ ok: false, error: 'not-found' });
    expect(loadRecipes(store)).toHaveLength(2);
    expect(deleteRecipe(store, 'a')).toEqual({ ok: true });
    expect(loadRecipes(store).map((r) => r.id)).toEqual(['b']);
  });

  it('keeps the recipe when storage refuses the delete', () => {
    const store = seeded(recipe('a', 'Pancakes'));
    const full: KeyValueStore = {
      getItem: (key) => store.getItem(key),
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(deleteRecipe(full, 'a')).toEqual({ ok: false, error: 'storage-failed' });
    expect(loadRecipes(store)).toHaveLength(1);
  });

  it('keeps the new buttons big on the recipes page', () => {
    const html = readFileSync(new URL('../recipes/index.html', import.meta.url), 'utf8');
    expect(html).toMatch(/id="export-recipes">Export</);
    expect(html).toMatch(/id="import-recipes">Import</);
    expect(html).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/);
  });
});
