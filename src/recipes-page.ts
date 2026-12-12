import {
  EXPORT_FILE_NAME,
  finishExport,
  importErrorMessage,
  importRecipes,
  importSummary,
  prepareExport,
} from './backup';
import {
  addRecipe,
  deleteRecipe,
  findRecipe,
  listMode,
  loadRecipes,
  parseLines,
  recipeIdFromSearch,
  recipeLink,
  shouldShowReminder,
  updateRecipe,
  type KeyValueStore,
  type Recipe,
} from './recipes';
import { NO_MATCH_MESSAGE, searchRecipes } from './search';

// Access localStorage inside the storage helpers' try/catch, including a blocked getter.
const store: KeyValueStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function must<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

const listView = must<HTMLElement>('list-view');
const emptyState = must<HTMLElement>('empty-state');
const listState = must<HTMLElement>('list-state');
const recipeList = must<HTMLUListElement>('recipe-list');
const recipeView = must<HTMLElement>('recipe-view');
const missingView = must<HTMLElement>('missing-view');
const viewName = must<HTMLElement>('view-name');
const viewIngredients = must<HTMLUListElement>('view-ingredients');
const viewSteps = must<HTMLOListElement>('view-steps');
const formView = must<HTMLElement>('form-view');
const formTitle = must<HTMLElement>('form-title');
const form = must<HTMLFormElement>('add-form');
const nameInput = must<HTMLInputElement>('recipe-name');
const ingredientsInput = must<HTMLTextAreaElement>('recipe-ingredients');
const stepsInput = must<HTMLTextAreaElement>('recipe-steps');
const formError = must<HTMLElement>('form-error');
const confirmView = must<HTMLElement>('confirm-view');
const confirmText = must<HTMLElement>('confirm-text');
const reminder = must<HTMLElement>('export-reminder');
const backupMessage = must<HTMLElement>('backup-message');
const importInput = must<HTMLInputElement>('import-file');
const searchInput = must<HTMLInputElement>('recipe-search');
const noMatch = must<HTMLElement>('no-match');

// The list follows what is typed; clearing the box shows every recipe again.
searchInput.addEventListener('input', renderList);

/** The recipe being edited, or null when the form is adding a new one. */
let editingId: string | null = null;

function showOnly(view: HTMLElement): void {
  for (const section of [listView, recipeView, missingView, formView, confirmView]) {
    section.hidden = section !== view;
  }
  // A message about a backup or a delete belongs to the list only.
  if (view !== listView) showBackupMessage('', false);
}

function showBackupMessage(text: string, isError: boolean): void {
  backupMessage.textContent = text;
  backupMessage.classList.toggle('is-error', isError);
}

function renderList(): void {
  const recipes = loadRecipes(store);
  const mode = listMode(recipes);
  emptyState.hidden = mode !== 'empty';
  listState.hidden = mode !== 'list';
  reminder.hidden = !shouldShowReminder(store, recipes);
  const shown = searchRecipes(recipes, searchInput.value);
  noMatch.textContent = NO_MATCH_MESSAGE;
  noMatch.hidden = mode !== 'list' || shown.length > 0;
  recipeList.replaceChildren(
    ...shown.map((recipe) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'recipe-row';
      link.href = recipeLink(recipe.id);
      link.textContent = recipe.name;
      row.append(link);
      return row;
    }),
  );
}

function showList(): void {
  showOnly(listView);
  renderList();
  window.scrollTo(0, 0);
}

function renderRecipe(recipe: Recipe): void {
  viewName.textContent = recipe.name;
  viewIngredients.replaceChildren(
    ...recipe.ingredients.map((line) => {
      const item = document.createElement('li');
      item.textContent = line;
      return item;
    }),
  );
  viewSteps.replaceChildren(
    ...recipe.steps.map((line) => {
      const item = document.createElement('li');
      item.textContent = line;
      return item;
    }),
  );
}

/** Show the saved recipe with this id, or a plain message with a way back. */
function showRecipe(id: string): void {
  const recipe = findRecipe(loadRecipes(store), id);
  if (!recipe) {
    showOnly(missingView);
  } else {
    renderRecipe(recipe);
    showOnly(recipeView);
  }
  window.scrollTo(0, 0);
}

function showForm(recipe?: Recipe): void {
  editingId = recipe ? recipe.id : null;
  form.reset();
  formError.textContent = '';
  formTitle.textContent = recipe ? 'Edit recipe' : 'Add a recipe';
  if (recipe) {
    nameInput.value = recipe.name;
    ingredientsInput.value = recipe.ingredients.join('\n');
    stepsInput.value = recipe.steps.join('\n');
  }
  showOnly(formView);
  window.scrollTo(0, 0);
  nameInput.focus();
}

/** Leave the form: back to the recipe being edited, or to the list when adding. */
function leaveForm(): void {
  if (editingId !== null) {
    showRecipe(editingId);
  } else {
    showList();
  }
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-action="add"]')) {
  button.addEventListener('click', () => {
    showForm();
  });
}

must<HTMLButtonElement>('edit-recipe').addEventListener('click', () => {
  const id = recipeIdFromSearch(window.location.search);
  const recipe = id === null ? undefined : findRecipe(loadRecipes(store), id);
  if (recipe) showForm(recipe);
});

must<HTMLButtonElement>('cancel-add').addEventListener('click', leaveForm);

/** The recipe the page address points to, if it is saved. */
function currentRecipe(): Recipe | undefined {
  const id = recipeIdFromSearch(window.location.search);
  return id === null ? undefined : findRecipe(loadRecipes(store), id);
}

// Deleting always asks first. Only the big Delete on the question really deletes.
must<HTMLButtonElement>('delete-recipe').addEventListener('click', () => {
  const recipe = currentRecipe();
  if (!recipe) return;
  confirmText.textContent = `Do you want to delete "${recipe.name}"?`;
  showOnly(confirmView);
  window.scrollTo(0, 0);
});

must<HTMLButtonElement>('cancel-delete').addEventListener('click', () => {
  const recipe = currentRecipe();
  if (recipe) {
    showRecipe(recipe.id);
  } else {
    showList();
  }
});

must<HTMLButtonElement>('confirm-delete').addEventListener('click', () => {
  const recipe = currentRecipe();
  if (!recipe) {
    showOnly(missingView);
    return;
  }
  const result = deleteRecipe(store, recipe.id);
  if (!result.ok && result.error === 'storage-failed') {
    confirmText.textContent =
      'The recipe could not be deleted. The phone may be blocking storage. It is still saved.';
    return;
  }
  // Back to the plain list address so a reload does not look for the deleted recipe.
  window.history.replaceState(null, '', window.location.pathname);
  showList();
  showBackupMessage(`"${recipe.name}" was deleted.`, false);
});

// Export: one file with every recipe, then the reminder goes away.
must<HTMLButtonElement>('export-recipes').addEventListener('click', () => {
  const result = prepareExport(store);
  if (!result.ok) {
    showBackupMessage('You have no recipes to export yet.', true);
    return;
  }
  const blob = new Blob([result.text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = EXPORT_FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
  finishExport(store);
  showBackupMessage(
    `Saved ${result.count} ${result.count === 1 ? 'recipe' : 'recipes'} to ${EXPORT_FILE_NAME}.`,
    false,
  );
  renderList();
});

// Import: read the chosen file, check it, and merge it in.
must<HTMLButtonElement>('import-recipes').addEventListener('click', () => {
  importInput.click();
});

importInput.addEventListener('change', () => {
  const file = importInput.files?.[0];
  if (!file) return;
  file
    .text()
    .then((text) => {
      const result = importRecipes(store, text);
      if (result.ok) {
        showBackupMessage(importSummary(result), false);
      } else {
        showBackupMessage(importErrorMessage(result.error), true);
      }
    })
    .catch(() => {
      showBackupMessage(importErrorMessage('not-json'), true);
    })
    .finally(() => {
      // Clear the choice so picking the same file again still runs.
      importInput.value = '';
      renderList();
    });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = {
    name: nameInput.value,
    ingredients: parseLines(ingredientsInput.value),
    steps: parseLines(stepsInput.value),
  };
  const result =
    editingId === null
      ? addRecipe(store, input)
      : updateRecipe(store, editingId, input);
  if (!result.ok) {
    if (result.error === 'name-empty') {
      formError.textContent = 'Please type a name for the recipe.';
      nameInput.focus();
    } else if (result.error === 'not-found') {
      formError.textContent = 'That recipe could not be found, so the change was not saved.';
    } else {
      formError.textContent =
        'The recipe could not be saved. The phone may be out of room or blocking storage.';
    }
    return;
  }
  leaveForm();
});

const openId = recipeIdFromSearch(window.location.search);
if (openId === null) {
  showList();
} else {
  showRecipe(openId);
}
