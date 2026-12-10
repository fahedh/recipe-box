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

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isRecipe(value: unknown): value is Recipe {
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
  return saved ? { ok: true, recipe } : { ok: false, error: 'storage-failed' };
}

/** What the recipes page shows: the empty state with its big button, or the list. */
export function listMode(recipes: Recipe[]): 'empty' | 'list' {
  return recipes.length === 0 ? 'empty' : 'list';
}
