import { describe, expect, it } from 'vitest';
import { startHomeCount, type CountPage } from './home-count';
import { addRecipe, deleteRecipe, loadRecipes, type KeyValueStore } from './recipes';

function fakeStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function firstId(store: KeyValueStore): string {
  const first = loadRecipes(store)[0];
  if (!first) throw new Error('expected a saved recipe');
  return first.id;
}

/** A stand-in home page: one count element and the pageshow listeners it was given. */
function fakePage(withElement = true): {
  page: CountPage;
  element: { textContent: string | null };
  show: () => void;
} {
  const element = { textContent: '' as string | null };
  const listeners: Array<() => void> = [];
  return {
    page: {
      countElement: () => (withElement ? element : null),
      onPageShow: (listener) => listeners.push(listener),
    },
    element,
    show: () => listeners.forEach((listener) => listener()),
  };
}

const input = { name: 'Pancakes', ingredients: ['eggs'], steps: ['Cook'] };

describe('home page count display', () => {
  it('home-count-initial-zero: opening home with no recipes shows No recipes yet', () => {
    const { page, element } = fakePage();
    startHomeCount(page, fakeStore());
    expect(element.textContent).toBe('No recipes yet');
  });

  it('home-count-initial-one: opening home with one recipe shows 1 recipe saved', () => {
    const store = fakeStore();
    addRecipe(store, input);
    const { page, element } = fakePage();
    startHomeCount(page, store);
    expect(element.textContent).toBe('1 recipe saved');
  });

  it('home-count-initial-twelve: opening home with twelve recipes shows 12 recipes saved', () => {
    const store = fakeStore();
    for (let i = 0; i < 12; i += 1) addRecipe(store, { ...input, name: `Recipe ${i}` });
    const { page, element } = fakePage();
    startHomeCount(page, store);
    expect(element.textContent).toBe('12 recipes saved');
  });

  it('home-count-refresh-after-add: returning home after adding a recipe shows the new count', () => {
    const store = fakeStore();
    const { page, element, show } = fakePage();
    startHomeCount(page, store);
    expect(element.textContent).toBe('No recipes yet');
    addRecipe(store, input);
    show();
    expect(element.textContent).toBe('1 recipe saved');
    addRecipe(store, { ...input, name: 'Soup' });
    show();
    expect(element.textContent).toBe('2 recipes saved');
  });

  it('home-count-refresh-after-delete: returning home after deleting a recipe shows the new count', () => {
    const store = fakeStore();
    addRecipe(store, input);
    addRecipe(store, { ...input, name: 'Soup' });
    const { page, element, show } = fakePage();
    startHomeCount(page, store);
    expect(element.textContent).toBe('2 recipes saved');
    deleteRecipe(store, firstId(store));
    show();
    expect(element.textContent).toBe('1 recipe saved');
    deleteRecipe(store, firstId(store));
    show();
    expect(element.textContent).toBe('No recipes yet');
  });

  it('home-count-no-element: a page without the count element does not fail', () => {
    const { page, show } = fakePage(false);
    expect(() => {
      startHomeCount(page, fakeStore());
      show();
    }).not.toThrow();
  });
});
