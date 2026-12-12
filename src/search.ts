import type { Recipe } from './recipes';

/** Make text easy to compare: trim, turn runs of spaces into one space, ignore capital letters. */
export function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * True when the typed ingredient appears in any of the recipe's ingredient lines.
 * Capital letters and extra spaces do not matter. An empty search matches every recipe.
 */
export function recipeUsesIngredient(recipe: Recipe, query: string): boolean {
  const wanted = normalizeText(query);
  if (wanted === '') return true;
  return recipe.ingredients.some((line) => normalizeText(line).includes(wanted));
}

/** The recipes that use the typed ingredient, in their saved order. */
export function searchRecipes(recipes: Recipe[], query: string): Recipe[] {
  if (normalizeText(query) === '') return recipes;
  return recipes.filter((recipe) => recipeUsesIngredient(recipe, query));
}

/** The plain sentence shown when a search finds nothing. */
export const NO_MATCH_MESSAGE = 'No recipes use that ingredient';
