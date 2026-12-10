import { addRecipe, listMode, loadRecipes, parseLines } from './recipes';

function must<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

const listView = must<HTMLElement>('list-view');
const emptyState = must<HTMLElement>('empty-state');
const listState = must<HTMLElement>('list-state');
const recipeList = must<HTMLUListElement>('recipe-list');
const formView = must<HTMLElement>('form-view');
const form = must<HTMLFormElement>('add-form');
const nameInput = must<HTMLInputElement>('recipe-name');
const ingredientsInput = must<HTMLTextAreaElement>('recipe-ingredients');
const stepsInput = must<HTMLTextAreaElement>('recipe-steps');
const formError = must<HTMLElement>('form-error');

function renderList(): void {
  const recipes = loadRecipes(window.localStorage);
  const mode = listMode(recipes);
  emptyState.hidden = mode !== 'empty';
  listState.hidden = mode !== 'list';
  recipeList.replaceChildren(
    ...recipes.map((recipe) => {
      const row = document.createElement('li');
      row.className = 'recipe-row';
      row.textContent = recipe.name;
      return row;
    }),
  );
}

function showForm(): void {
  form.reset();
  formError.textContent = '';
  listView.hidden = true;
  formView.hidden = false;
  nameInput.focus();
}

function showList(): void {
  formView.hidden = true;
  listView.hidden = false;
  renderList();
  window.scrollTo(0, 0);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-action="add"]')) {
  button.addEventListener('click', showForm);
}
must<HTMLButtonElement>('cancel-add').addEventListener('click', showList);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const result = addRecipe(window.localStorage, {
    name: nameInput.value,
    ingredients: parseLines(ingredientsInput.value),
    steps: parseLines(stepsInput.value),
  });
  if (!result.ok) {
    if (result.error === 'name-empty') {
      formError.textContent = 'Please type a name for the recipe.';
      nameInput.focus();
    } else {
      formError.textContent =
        'The recipe could not be saved. The phone may be out of room or blocking storage.';
    }
    return;
  }
  showList();
});

renderList();
