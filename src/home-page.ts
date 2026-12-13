import { startHomeCount } from './home-count';
import { loadRecipes, recipeLink, type KeyValueStore } from './recipes';
import { NO_MATCH_MESSAGE, searchRecipes } from './search';

// Access localStorage inside the storage helpers' try/catch, including a blocked getter.
const store: KeyValueStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

startHomeCount(
  {
    countElement: () => document.getElementById('recipe-count'),
    onPageShow: (listener) => window.addEventListener('pageshow', listener),
  },
  store,
);

const searchInput = document.getElementById('recipe-search') as HTMLInputElement;
const recipeList = document.getElementById('recipe-list') as HTMLUListElement;
const noMatch = document.getElementById('no-match') as HTMLElement;

function renderSearch(): void {
  const recipes = loadRecipes(store);
  const shown = searchRecipes(recipes, searchInput.value);
  noMatch.textContent = NO_MATCH_MESSAGE;
  noMatch.hidden = recipes.length === 0 || shown.length > 0;
  recipeList.replaceChildren(
    ...shown.map((recipe) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'recipe-row';
      // recipeLink is relative to Recipes; Home is one folder above it.
      link.href = `recipes/${recipeLink(recipe.id)}`;
      link.textContent = recipe.name;
      row.append(link);
      return row;
    }),
  );
}

searchInput.addEventListener('input', renderSearch);
window.addEventListener('pageshow', renderSearch);
renderSearch();
