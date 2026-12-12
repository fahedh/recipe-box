import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Recipe } from './recipes';
import { NO_MATCH_MESSAGE, normalizeText, recipeUsesIngredient, searchRecipes } from './search';

function recipe(id: string, name: string, ingredients: string[]): Recipe {
  return { id, name, ingredients, steps: ['Cook it.'], updatedAt: 1 };
}

const pancakes = recipe('1', 'Pancakes', ['2 cups flour', '2 Eggs', '1 cup milk']);
const omelette = recipe('2', 'Omelette', ['3 eggs', 'Pinch of salt']);
const soup = recipe('3', 'Tomato soup', ['6 tomatoes', 'Olive  Oil', 'salt']);
const all = [pancakes, omelette, soup];

describe('finding a recipe by an ingredient', () => {
  it('search-lists-matches: typing an ingredient lists only the recipes that use it', () => {
    expect(searchRecipes(all, 'eggs').map((r) => r.name)).toEqual(['Pancakes', 'Omelette']);
    expect(searchRecipes(all, 'tomato').map((r) => r.name)).toEqual(['Tomato soup']);
    // A recipe's name alone does not count: only its ingredients do.
    expect(searchRecipes(all, 'pancakes')).toEqual([]);
    // Clearing the box shows every recipe again, in the saved order.
    expect(searchRecipes(all, '')).toEqual(all);
    expect(searchRecipes(all, '   ')).toEqual(all);
  });

  it('search-forgiving: matching ignores capital letters and extra spaces', () => {
    expect(searchRecipes(all, 'EGGS').map((r) => r.name)).toEqual(['Pancakes', 'Omelette']);
    expect(searchRecipes(all, '   eGgS   ').map((r) => r.name)).toEqual(['Pancakes', 'Omelette']);
    expect(searchRecipes(all, 'olive oil').map((r) => r.name)).toEqual(['Tomato soup']);
    expect(searchRecipes(all, '  OLIVE     oil ').map((r) => r.name)).toEqual(['Tomato soup']);
    expect(recipeUsesIngredient(pancakes, 'CUP   MILK')).toBe(true);
    expect(normalizeText('  Olive \t  Oil  ')).toBe('olive oil');
  });

  it('search-no-match: when nothing matches, a plain message says so', () => {
    expect(searchRecipes(all, 'chocolate')).toEqual([]);
    expect(searchRecipes([], 'eggs')).toEqual([]);
    expect(NO_MATCH_MESSAGE).toBe('No recipes use that ingredient');
    const html = readFileSync(new URL('../recipes/index.html', import.meta.url), 'utf8');
    expect(html).toMatch(/id="no-match"/);
  });

  it('keeps the search box big and easy to tap on the recipes page', () => {
    const html = readFileSync(new URL('../recipes/index.html', import.meta.url), 'utf8');
    expect(html).toMatch(/id="recipe-search"/);
    expect(html).toMatch(/<label for="recipe-search">/);
    expect(html).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/);
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
    expect(css).toMatch(/#recipe-search[^}]*min-height:\s*4rem/);
  });
});
