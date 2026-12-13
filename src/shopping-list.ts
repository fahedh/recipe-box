import type { KeyValueStore, Recipe } from './recipes';

export interface ShoppingItem {
  text: string;
  checked: boolean;
}

export const SHOPPING_STORAGE_KEY = 'recipe-box:shopping-list:v1';

export function cleanItem(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function itemKey(text: string): string {
  return cleanItem(text).toLowerCase();
}

/** The words for how many entries are on the list, ticked ones included. */
export function shoppingCountText(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

/** Keep the first wording and tick state. Whole lines match; quantities are not added. */
export function mergeItems(items: readonly ShoppingItem[], lines: readonly string[]): ShoppingItem[] {
  const result = items.map((item) => ({ ...item }));
  const seen = new Set(result.map((item) => itemKey(item.text)));
  for (const line of lines) {
    const text = cleanItem(line);
    const key = itemKey(text);
    if (key === '' || seen.has(key)) continue;
    seen.add(key);
    result.push({ text, checked: false });
  }
  return result;
}

/** Only chosen recipes contribute ingredients, in the recipes' saved order. */
export function addRecipeIngredients(
  items: readonly ShoppingItem[],
  recipes: readonly Recipe[],
  chosenIds: readonly string[],
): ShoppingItem[] {
  const chosen = new Set(chosenIds);
  return mergeItems(items, recipes.filter((recipe) => chosen.has(recipe.id)).flatMap((r) => r.ingredients));
}

export function tickItem(items: readonly ShoppingItem[], text: string, checked: boolean): ShoppingItem[] {
  const key = itemKey(text);
  return items.map((item) => itemKey(item.text) === key ? { ...item, checked } : { ...item });
}

export function removeItem(items: readonly ShoppingItem[], text: string): ShoppingItem[] {
  return items.filter((item) => itemKey(item.text) !== itemKey(text)).map((item) => ({ ...item }));
}

/** Restore a cleared group around surviving original neighbours, keeping later additions.
 * A re-added matching line becomes the original ticked entry in its original place.
 * The page saves the result before consuming this recovery snapshot.
 */
export function restoreBoughtItems(items: readonly ShoppingItem[], before: readonly ShoppingItem[]): ShoppingItem[] {
  const boughtKeys = new Set(before.filter((item) => item.checked).map((item) => itemKey(item.text)));
  const next = items.filter((item) => !boughtKeys.has(itemKey(item.text))).map((item) => ({ ...item }));
  const originalKeys = before.map((item) => itemKey(item.text));
  for (const [index, item] of before.entries()) {
    if (!item.checked) continue;
    const laterKeys = new Set(originalKeys.slice(index + 1));
    let position = next.findIndex((entry) => laterKeys.has(itemKey(entry.text)));
    if (position === -1) {
      const earlierKeys = new Set(originalKeys.slice(0, index));
      position = 0;
      for (const [currentIndex, entry] of next.entries()) {
        if (earlierKeys.has(itemKey(entry.text))) position = currentIndex + 1;
      }
    }
    next.splice(position, 0, { ...item });
  }
  return next;
}

/** Missing or damaged storage never crashes the page; valid entries remain usable. */
export function loadShoppingList(store: KeyValueStore): ShoppingItem[] {
  try {
    const parsed: unknown = JSON.parse(store.getItem(SHOPPING_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const result: ShoppingItem[] = [];
    const seen = new Set<string>();
    for (const value of parsed) {
      if (typeof value !== 'object' || value === null) continue;
      const entry = value as Record<string, unknown>;
      if (typeof entry.text !== 'string' || typeof entry.checked !== 'boolean') continue;
      const text = cleanItem(entry.text);
      const key = itemKey(text);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      result.push({ text, checked: entry.checked });
    }
    return result;
  } catch {
    return [];
  }
}

/** The caller keeps the previous screen state if storage is full or blocked. */
export function saveShoppingList(store: KeyValueStore, items: readonly ShoppingItem[]): boolean {
  try {
    store.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}
