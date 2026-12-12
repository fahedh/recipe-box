import { loadRecipes, recipeCountText, type KeyValueStore } from './recipes';

// Access localStorage inside the storage helpers' try/catch, including a blocked getter.
const store: KeyValueStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function showCount(): void {
  const count = document.getElementById('recipe-count');
  if (!count) return;
  count.textContent = recipeCountText(loadRecipes(store).length);
}

// Read the saved recipes each time the page opens, including when browser Back restores it.
showCount();
window.addEventListener('pageshow', showCount);
