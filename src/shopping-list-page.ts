import { loadRecipes, type KeyValueStore } from './recipes';
import {
  addRecipeIngredients,
  cleanItem,
  itemKey,
  loadShoppingList,
  mergeItems,
  removeItem,
  saveShoppingList,
  shoppingCountText,
  tickItem,
  type ShoppingItem,
} from './shopping-list';

function must<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

// Access localStorage inside the storage helpers' try/catch, including a blocked getter.
const store: KeyValueStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const recipes = loadRecipes(store);
let items = loadShoppingList(store);
let removed: { item: ShoppingItem; index: number } | null = null;
const list = must<HTMLUListElement>('shopping-items');
const message = must<HTMLElement>('shopping-message');
const error = must<HTMLElement>('shopping-error');
const empty = must<HTMLElement>('shopping-empty');
const countLine = must<HTMLElement>('shopping-count');
const undo = must<HTMLButtonElement>('undo-remove');
const ownInput = must<HTMLInputElement>('own-item');
const picker = must<HTMLFieldSetElement>('recipe-picker');
const clear = must<HTMLButtonElement>('clear-shopping-list');
const clearConfirmation = must<HTMLElement>('clear-list-confirmation');
const clearQuestion = must<HTMLElement>('clear-list-question');
const cancelClear = must<HTMLButtonElement>('cancel-clear-list');

must<HTMLButtonElement>('print-shopping-list').addEventListener('click', () => {
  window.print();
});

function save(next: ShoppingItem[]): boolean {
  error.textContent = '';
  if (!saveShoppingList(store, next)) {
    message.textContent = '';
    error.textContent = 'The change could not be saved. The phone may be out of room or blocking storage. Please try again.';
    return false;
  }
  items = next;
  return true;
}

clear.addEventListener('click', () => {
  if (items.length === 0) return;
  clearConfirmation.hidden = false;
  cancelClear.focus();
});

function closeClearConfirmation(): void {
  clearConfirmation.hidden = true;
  clear.focus();
}

cancelClear.addEventListener('click', closeClearConfirmation);

must<HTMLButtonElement>('confirm-clear-list').addEventListener('click', () => {
  if (clearConfirmation.hidden) return;
  closeClearConfirmation();
  if (!save([])) return;
  removed = null;
  message.textContent = 'Shopping list cleared.';
  renderList();
  ownInput.focus();
});

function renderList(focusIndex?: number): void {
  empty.hidden = items.length > 0;
  clear.hidden = items.length === 0;
  if (items.length === 0) clearConfirmation.hidden = true;
  clearQuestion.textContent = `Remove all ${shoppingCountText(items.length)} from your list?`;
  countLine.textContent = items.length === 0 ? 'Your list is empty' : shoppingCountText(items.length);
  undo.hidden = removed === null;
  list.replaceChildren(...items.map((item, index) => {
    const row = document.createElement('li');
    row.className = 'shopping-row';
    const label = document.createElement('label');
    label.className = 'check-row';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = item.checked;
    const text = document.createElement('span');
    text.textContent = item.text;
    text.classList.toggle('item-checked', item.checked);
    checkbox.addEventListener('change', () => {
      if (save(tickItem(items, item.text, checkbox.checked))) {
        text.classList.toggle('item-checked', checkbox.checked);
        message.textContent = checkbox.checked ? `${item.text} ticked off.` : `${item.text} unticked.`;
      } else {
        checkbox.checked = !checkbox.checked;
      }
    });
    label.append(checkbox, text);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${item.text}`);
    remove.addEventListener('click', () => {
      // Read the current item: it may have been ticked since this row was rendered.
      const current = items.find((entry) => itemKey(entry.text) === itemKey(item.text));
      if (!current || !save(removeItem(items, item.text))) return;
      removed = { item: { ...current }, index };
      message.textContent = `${item.text} removed. You can undo the latest removal during this visit.`;
      renderList(index);
    });
    row.append(label, remove);
    return row;
  }));
  if (focusIndex !== undefined) {
    const next = list.children[Math.min(focusIndex, items.length - 1)]?.querySelector('button');
    (next ?? undo).focus();
  }
}

undo.addEventListener('click', () => {
  const latest = removed;
  if (!latest) return;
  const next = items.map((item) => ({ ...item }));
  if (!next.some((item) => itemKey(item.text) === itemKey(latest.item.text))) {
    next.splice(latest.index, 0, latest.item);
  }
  if (!save(next)) return;
  const restoredIndex = next.findIndex((item) => itemKey(item.text) === itemKey(latest.item.text));
  message.textContent = `${latest.item.text} restored.`;
  removed = null;
  renderList();
  list.children[restoredIndex]?.querySelector('input')?.focus();
});

must<HTMLFormElement>('own-item-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = cleanItem(ownInput.value);
  if (!text) {
    error.textContent = 'Please type an item to add.';
    ownInput.focus();
    return;
  }
  const next = mergeItems(items, [text]);
  const added = next.length > items.length;
  if (!save(next)) return;
  message.textContent = added ? `${text} added.` : `${text} is already on your list.`;
  ownInput.value = '';
  renderList();
  ownInput.focus();
});

must<HTMLElement>('no-recipes').hidden = recipes.length > 0;
picker.hidden = recipes.length === 0;
must<HTMLButtonElement>('add-ingredients').hidden = recipes.length === 0;
for (const recipe of recipes) {
  const label = document.createElement('label');
  label.className = 'check-row';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.value = recipe.id;
  const name = document.createElement('span');
  name.textContent = recipe.name;
  label.append(checkbox, name);
  picker.append(label);
}

must<HTMLFormElement>('recipe-picker-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const chosen = Array.from(picker.querySelectorAll<HTMLInputElement>('input:checked'));
  if (chosen.length === 0) {
    error.textContent = 'Pick at least one recipe first.';
    return;
  }
  const next = addRecipeIngredients(items, recipes, chosen.map((input) => input.value));
  const count = next.length - items.length;
  if (!save(next)) return;
  message.textContent = count === 0
    ? 'No new ingredients to add. Any listed ingredients are already on your list.'
    : `Added ${count} ${count === 1 ? 'item' : 'items'} from your recipes.`;
  for (const input of chosen) input.checked = false;
  renderList();
});

renderList();
