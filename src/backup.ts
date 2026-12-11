import {
  clearChanged,
  isRecipe,
  loadRecipes,
  markChanged,
  saveAllRecipes,
  type KeyValueStore,
  type Recipe,
} from './recipes';

/** The backup file: one JSON file with every saved recipe. Nothing leaves the phone except this file. */
export const EXPORT_APP = 'recipe-box';
export const EXPORT_VERSION = 1;
export const EXPORT_FILE_NAME = 'recipe-box-export.json';

export interface ExportFile {
  app: typeof EXPORT_APP;
  version: number;
  /** When the file was made, as a date and time text. */
  exportedAt: string;
  recipes: Recipe[];
}

/** Put every saved recipe in one versioned file. */
export function buildExport(recipes: Recipe[], now: number = Date.now()): ExportFile {
  return {
    app: EXPORT_APP,
    version: EXPORT_VERSION,
    exportedAt: new Date(now).toISOString(),
    recipes,
  };
}

/** The text saved into the downloaded file. */
export function exportFileText(recipes: Recipe[], now: number = Date.now()): string {
  return JSON.stringify(buildExport(recipes, now), null, 2);
}

export type ParseError = 'not-json' | 'wrong-file' | 'newer-version' | 'broken-recipes';

export type ParseResult = { ok: true; recipes: Recipe[] } | { ok: false; error: ParseError };

/**
 * Check the text of a chosen file. Only a complete, valid Recipe Box file is accepted:
 * a single broken recipe makes the whole file count as corrupt, so nothing is half imported.
 */
export function parseExport(text: string): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not-json' };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'wrong-file' };
  }
  const file = parsed as Record<string, unknown>;
  if (file.app !== EXPORT_APP || typeof file.version !== 'number' || !Array.isArray(file.recipes)) {
    return { ok: false, error: 'wrong-file' };
  }
  if (file.version > EXPORT_VERSION) return { ok: false, error: 'newer-version' };
  if (file.version < 1 || !Number.isInteger(file.version)) return { ok: false, error: 'wrong-file' };
  const entries: unknown[] = file.recipes;
  const recipes: Recipe[] = [];
  for (const entry of entries) {
    if (!isRecipe(entry)) return { ok: false, error: 'broken-recipes' };
    recipes.push(entry);
  }
  return { ok: true, recipes };
}

/** A plain sentence for the owner for each way a file can be refused. */
export function importErrorMessage(error: ParseError | 'storage-failed'): string {
  switch (error) {
    case 'not-json':
      return 'That file could not be read. Nothing was changed. Please choose a file saved with Export.';
    case 'wrong-file':
      return 'That is not a Recipe Box file. Nothing was changed. Please choose a file saved with Export.';
    case 'newer-version':
      return 'That file was made by a newer version of Recipe Box. Nothing was changed.';
    case 'broken-recipes':
      return 'That file is damaged, so it was not loaded. Nothing was changed.';
    case 'storage-failed':
      return 'The recipes could not be saved. The phone may be out of room or blocking storage. Nothing was changed.';
  }
}

export interface MergeResult {
  recipes: Recipe[];
  added: number;
  updated: number;
}

/**
 * Merge by id. A recipe already here is never duplicated: when the file has the same id,
 * the more recently saved copy wins (the one already here when they are equal).
 * Recipes already here keep their place; new ones are added at the end.
 */
export function mergeRecipes(existing: Recipe[], incoming: Recipe[]): MergeResult {
  const merged = [...existing];
  const positions = new Map<string, number>();
  merged.forEach((recipe, index) => positions.set(recipe.id, index));
  let added = 0;
  let updated = 0;
  for (const recipe of incoming) {
    const index = positions.get(recipe.id);
    if (index === undefined) {
      positions.set(recipe.id, merged.length);
      merged.push(recipe);
      added += 1;
    } else if (recipe.updatedAt > (merged[index] as Recipe).updatedAt) {
      merged[index] = recipe;
      updated += 1;
    }
  }
  return { recipes: merged, added, updated };
}

export type ImportResult =
  | { ok: true; added: number; updated: number; total: number }
  | { ok: false; error: ParseError | 'storage-failed' };

/**
 * Load a backup file's text into the saved recipes. On any problem nothing is written.
 * The "changed since export" marker is set only when something was really added or updated.
 */
export function importRecipes(store: KeyValueStore, text: string): ImportResult {
  const parsed = parseExport(text);
  if (!parsed.ok) return parsed;
  const merge = mergeRecipes(loadRecipes(store), parsed.recipes);
  if (merge.added + merge.updated === 0) {
    return { ok: true, added: 0, updated: 0, total: merge.recipes.length };
  }
  if (!saveAllRecipes(store, merge.recipes)) return { ok: false, error: 'storage-failed' };
  markChanged(store);
  return { ok: true, added: merge.added, updated: merge.updated, total: merge.recipes.length };
}

/** A plain sentence about what an import did. */
export function importSummary(result: { added: number; updated: number }): string {
  const { added, updated } = result;
  if (added + updated === 0) return 'Nothing new to add. All of those recipes are already here.';
  const parts: string[] = [];
  if (added > 0) parts.push(`${added} ${added === 1 ? 'recipe' : 'recipes'} added`);
  if (updated > 0) parts.push(`${updated} ${updated === 1 ? 'recipe' : 'recipes'} updated`);
  return `Done: ${parts.join(' and ')}.`;
}

export type ExportResult = { ok: true; text: string; count: number } | { ok: false; error: 'nothing-to-export' };

/**
 * Make the backup text from everything saved. Clearing the "changed" marker is a separate step
 * (finishExport) so it only happens once the page has really handed the file to the browser.
 */
export function prepareExport(store: KeyValueStore, now: number = Date.now()): ExportResult {
  const recipes = loadRecipes(store);
  if (recipes.length === 0) return { ok: false, error: 'nothing-to-export' };
  return { ok: true, text: exportFileText(recipes, now), count: recipes.length };
}

/** Call after the file was handed to the browser: the reminder goes away. */
export function finishExport(store: KeyValueStore): void {
  clearChanged(store);
}
