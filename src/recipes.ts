/** Recipes live only in the phone's browser (localStorage). Nothing leaves the phone. */

export interface Recipe {
  id: string;
  name: string;
  ingredients: string[];
  steps: string[];
  /** Milliseconds since 1970, set each time the recipe is saved. */
  updatedAt: number;
}

export interface RecipeInput {
  name: string;
  ingredients: string[];
  steps: string[];
}

/** The part of localStorage this module uses, so tests can pass a plain stand-in. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Versioned key: a future change to the saved shape can use v2 without clashing. */
export const STORAGE_KEY = 'recipe-box:v1';

/** Marker kept next to the recipes: "1" when recipes changed since the last export, "0" after it. */
export const CHANGED_KEY = 'recipe-box:changed-since-export:v1';

/** Remember that the recipes changed, so the page can remind the owner to export. Never throws. */
export function markChanged(store: KeyValueStore): void {
  try {
    store.setItem(CHANGED_KEY, '1');
  } catch {
    // The recipes matter more than the reminder.
  }
}

/** Forget the change marker, after the recipes were exported. Never throws. */
export function clearChanged(store: KeyValueStore): void {
  try {
    store.setItem(CHANGED_KEY, '0');
  } catch {
    // Nothing more to do: the reminder just stays.
  }
}

/** True when the marker is set. */
export function hasChangedSinceExport(store: KeyValueStore): boolean {
  try {
    return store.getItem(CHANGED_KEY) === '1';
  } catch {
    return false;
  }
}

/** Show the reminder only while the marker is set and at least one recipe exists. */
export function shouldShowReminder(store: KeyValueStore, recipes: Recipe[]): boolean {
  return recipes.length > 0 && hasChangedSinceExport(store);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isRecipe(value: unknown): value is Recipe {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    v.id !== '' &&
    typeof v.name === 'string' &&
    isStringArray(v.ingredients) &&
    isStringArray(v.steps) &&
    typeof v.updatedAt === 'number' &&
    Number.isFinite(v.updatedAt)
  );
}

/**
 * Read all saved recipes. Missing, unreadable or corrupt data gives an empty list
 * (or just the good entries) and never throws.
 */
export function loadRecipes(store: KeyValueStore): Recipe[] {
  let raw: string | null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (raw === null || raw === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isRecipe);
}

/** Write the whole list. Returns false when the browser refuses (full or blocked storage). */
export function saveAllRecipes(store: KeyValueStore, recipes: Recipe[]): boolean {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(recipes));
    return true;
  } catch {
    return false;
  }
}

/** Split text into one entry per line, trimming each and dropping blank lines. */
export function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // randomUUID only exists on secure (https or localhost) pages.
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type AddResult =
  | { ok: true; recipe: Recipe }
  | { ok: false; error: 'name-empty' | 'storage-failed' };

/** Add a new recipe. The name must not be empty; ingredients and steps are trimmed. */
export function addRecipe(
  store: KeyValueStore,
  input: RecipeInput,
  now: number = Date.now(),
): AddResult {
  const name = input.name.trim();
  if (name === '') return { ok: false, error: 'name-empty' };
  const recipe: Recipe = {
    id: newId(),
    name,
    ingredients: input.ingredients.map((line) => line.trim()).filter((line) => line !== ''),
    steps: input.steps.map((line) => line.trim()).filter((line) => line !== ''),
    updatedAt: now,
  };
  const saved = saveAllRecipes(store, [...loadRecipes(store), recipe]);
  if (!saved) return { ok: false, error: 'storage-failed' };
  markChanged(store);
  return { ok: true, recipe };
}

/** Find one saved recipe by its id, or undefined when there is none with that id. */
export function findRecipe(recipes: Recipe[], id: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.id === id);
}

/** Read the recipe id from the page address, e.g. "?id=abc" gives "abc". Null when absent or empty. */
export function recipeIdFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get('id');
  return id === null || id.trim() === '' ? null : id;
}

/** The address (relative to the recipes page) that opens one recipe. */
export function recipeLink(id: string): string {
  return `?id=${encodeURIComponent(id)}`;
}

export type UpdateResult =
  | { ok: true; recipe: Recipe }
  | { ok: false; error: 'name-empty' | 'not-found' | 'storage-failed' };

/**
 * Change a saved recipe in place: same id and same place in the list, new name,
 * ingredients and steps. Nothing is written unless the whole update works.
 */
export function updateRecipe(
  store: KeyValueStore,
  id: string,
  input: RecipeInput,
  now: number = Date.now(),
): UpdateResult {
  const name = input.name.trim();
  if (name === '') return { ok: false, error: 'name-empty' };
  const recipes = loadRecipes(store);
  const index = recipes.findIndex((recipe) => recipe.id === id);
  if (index === -1) return { ok: false, error: 'not-found' };
  const recipe: Recipe = {
    id,
    name,
    ingredients: input.ingredients.map((line) => line.trim()).filter((line) => line !== ''),
    steps: input.steps.map((line) => line.trim()).filter((line) => line !== ''),
    updatedAt: now,
  };
  const next = recipes.map((existing, i) => (i === index ? recipe : existing));
  if (!saveAllRecipes(store, next)) return { ok: false, error: 'storage-failed' };
  markChanged(store);
  return { ok: true, recipe };
}

export type DeleteResult = { ok: true } | { ok: false; error: 'not-found' | 'storage-failed' };

/**
 * Remove one saved recipe for good. The page only calls this after the owner confirmed.
 * Nothing is written when the id is unknown or the browser refuses.
 */
export function deleteRecipe(store: KeyValueStore, id: string): DeleteResult {
  const recipes = loadRecipes(store);
  if (!recipes.some((recipe) => recipe.id === id)) return { ok: false, error: 'not-found' };
  if (!saveAllRecipes(store, recipes.filter((recipe) => recipe.id !== id))) {
    return { ok: false, error: 'storage-failed' };
  }
  markChanged(store);
  return { ok: true };
}

/** The plain words the home page shows for how many recipes are saved. */
export function recipeCountText(count: number): string {
  if (count <= 0) return 'No recipes yet';
  if (count === 1) return '1 recipe saved';
  return `${count} recipes saved`;
}

/** What the recipes page shows: the empty state with its big button, or the list. */
export function listMode(recipes: Recipe[]): 'empty' | 'list' {
  return recipes.length === 0 ? 'empty' : 'list';
}
