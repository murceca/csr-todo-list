import storage from './storage.js';
import loadRenderer from './render.js';
import { getTodoListId } from './ui-helpers.js';
import { parseCollection } from './collection-json.js';

let renderingEngine;
let activeRenderer;
let requestedEngine;
let rendererRequest = 0;
const { collection, loadError } = storage.getData();
let todoListCollection = collection;
let collectionRevision = 0;
let jsonDraft;
let draftRevision;

const jsonEditor = () => document.querySelector('[data-model="todo-list-collection-json"]');

const persistCollection = () => {
  collectionRevision++;
  const saved = storage.updateData(todoListCollection);
  document.querySelector('#storage-error').textContent = saved
    ? ''
    : 'Could not save to browser storage. Your latest changes are only available in this tab.';
};

const syncJsonEditor = () => {
  const editor = jsonEditor();
  editor.textContent = jsonDraft ?? JSON.stringify(todoListCollection, null, 2);
};

const setJsonError = (message) => {
  document.querySelector('#json-error').textContent = message;
};

const findItem = (target) => {
  const row = target.closest('[data-item-index]');
  const name = target.closest('.todo-list')?.querySelector('[data-model="todo-list-name"]');
  if (!row || !name) return;
  return todoListCollection[getTodoListId(name)]?.items[row.dataset.itemIndex];
};

const showCollection = (html) => {
  const container = document.querySelector('#todo-list-collection-container');
  container.innerHTML = html;
  const selector = container.querySelector('[data-model="rendering-engine"]');
  selector.value = requestedEngine;
  syncJsonEditor();
};

const switchRenderer = async (engine) => {
  const request = ++rendererRequest;
  requestedEngine = engine;
  const errorMessage = document.querySelector('#renderer-error');
  errorMessage.textContent = '';

  try {
    const renderer = await loadRenderer(engine);
    if (request !== rendererRequest) return;

    showCollection(renderer(todoListCollection));
    activeRenderer = renderer;
    renderingEngine = engine;
  } catch (error) {
    if (request !== rendererRequest) return;

    requestedEngine = renderingEngine;
    const selector = document.querySelector('[data-model="rendering-engine"]');
    if (selector) selector.value = renderingEngine;
    errorMessage.textContent = selector
      ? 'Could not switch templates. The previous renderer is still active.'
      : 'Could not load the to-do list. Reload the page to try again.';
    console.error(error);
  }
};

/**
 * Updates browsers storage and re-renders To-Do lists using selected template engine
 */
const updateUI = () => {
  persistCollection();
  showCollection(activeRenderer(todoListCollection));
};

/**
 * Adds events to DOM elements
 */
const attachEvents = () => {

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const target = event.target.closest('[data-action], [data-model="save-json"], [data-model="reset-json"]');
    if (!target) return;

    const { action, model, todoListItemId } = target.dataset;
    if (action === 'create-todo-list') {
      todoListCollection.push({ name: 'New List', items: [] });
    } else if (action === 'create-todo-list-item') {
      const todoList = todoListCollection[getTodoListId(target)];
      if (!todoList) return;
      todoList.items.push({ text: 'New item', checked: false });
    } else if (action === 'remove-todo-list' || action === 'remove-todo-list-item') {
      const listName = target.closest('.todo-list')?.querySelector('[data-model="todo-list-name"]');
      if (!listName) return;

      const listId = getTodoListId(listName);
      const todoList = todoListCollection[listId];
      if (!todoList) return;

      if (action === 'remove-todo-list') {
        todoListCollection.splice(listId, 1);
      } else {
        const itemId = Number(todoListItemId);
        if (!Number.isInteger(itemId) || itemId < 0 || itemId >= todoList.items.length) return;
        todoList.items.splice(itemId, 1);
      }
    } else if (model === 'reset-json') {
      jsonDraft = undefined;
      setJsonError('');
      syncJsonEditor();
      return;
    } else if (model === 'save-json') {
      if (jsonDraft === undefined) return;
      if (draftRevision !== collectionRevision) {
        setJsonError('The collection changed since you started editing. Copy your draft before resetting it to the latest collection.');
        return;
      }
      try {
        todoListCollection = parseCollection(jsonDraft);
      } catch (error) {
        setJsonError(error.message);
        return;
      }
      jsonDraft = undefined;
      setJsonError('');
    } else {
      return;
    }

    updateUI();
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    const model = target.dataset.model;
    if (model === 'todo-list-collection-json') {
      if (jsonDraft === undefined) draftRevision = collectionRevision;
      jsonDraft = target.innerText;
      return;
    }
    if (model === 'todo-list-name') {
      const todoListId = getTodoListId(target);
      todoListCollection[todoListId].name = target.innerText;
    } else if (model === 'todo-item-text') {
      const item = findItem(target);
      if (!item) return;
      item.text = target.innerText;
    } else {
      return;
    }
    persistCollection();
    if (jsonDraft === undefined) syncJsonEditor();
  });

  document.addEventListener('change', function (event) {
    const target = event.target;
    const dataModel = target.getAttribute('data-model');

    if (dataModel === 'rendering-engine') {
      switchRenderer(target.value);
    } else if (dataModel === 'todo-item-checked') {
      const item = findItem(target);
      if (!item) return;
      item.checked = target.checked;
      persistCollection();
      if (jsonDraft === undefined) syncJsonEditor();
    }
  });
};

const initialize = () => {
  if (loadError) {
    document.querySelector('#storage-error').textContent = 'Could not load the saved collection. Sample lists are shown.';
  }
  attachEvents();
  switchRenderer('ejs');
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
  initialize();
}
