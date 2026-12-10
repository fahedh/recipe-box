import {
  addRecipe,
  findRecipe,
  listMode,
  loadRecipes,
  parseLines,
  recipeIdFromSearch,
  recipeLink,
  updateRecipe,
  type Recipe,
} from './recipes';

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

/** The recipe being edited, or null when the form is adding a new one. */
let editingId: string | null = null;

function showOnly(view: HTMLElement): void {
  for (const section of [listView, recipeView, missingView, formView]) {
    section.hidden = section !== view;
  }
}

function renderList(): void {
  const recipes = loadRecipes(window.localStorage);
  const mode = listMode(recipes);
  emptyState.hidden = mode !== 'empty';
  listState.hidden = mode !== 'list';
  recipeList.replaceChildren(
    ...recipes.map((recipe) => {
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
  const recipe = findRecipe(loadRecipes(window.localStorage), id);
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
  const recipe = id === null ? undefined : findRecipe(loadRecipes(window.localStorage), id);
  if (recipe) showForm(recipe);
});

must<HTMLButtonElement>('cancel-add').addEventListener('click', leaveForm);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = {
    name: nameInput.value,
    ingredients: parseLines(ingredientsInput.value),
    steps: parseLines(stepsInput.value),
  };
  const result =
    editingId === null
      ? addRecipe(window.localStorage, input)
      : updateRecipe(window.localStorage, editingId, input);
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
