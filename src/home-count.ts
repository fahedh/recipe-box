import { loadRecipes, recipeCountText, type KeyValueStore } from './recipes';

/** The part of the page this module touches, so tests can pass a plain stand-in. */
export interface CountPage {
  /** The element that shows the count, or null when the page has none. */
  countElement(): { textContent: string | null } | null;
  /** Run `listener` every time the page is shown, including when browser Back restores it. */
  onPageShow(listener: () => void): void;
}

/** Read the saved recipes now and write the count words into the page. */
export function showRecipeCount(page: CountPage, store: KeyValueStore): void {
  const element = page.countElement();
  if (!element) return;
  element.textContent = recipeCountText(loadRecipes(store).length);
}

/** Show the count when the home page opens, and again each time it is shown after browser Back. */
export function startHomeCount(page: CountPage, store: KeyValueStore): void {
  showRecipeCount(page, store);
  page.onPageShow(() => showRecipeCount(page, store));
}
