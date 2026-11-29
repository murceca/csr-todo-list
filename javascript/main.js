import storage from './storage.js';
import loadRenderer from './render.js';
import { getTodoListId } from './ui-helpers.js';

let renderingEngine;
let activeRenderer;
let requestedEngine;
let rendererRequest = 0;
let todoListCollection = storage.getData();

const showCollection = (html) => {
  const container = document.querySelector('#todo-list-collection-container');
  container.innerHTML = html;
  const selector = container.querySelector('[data-model="rendering-engine"]');
  selector.value = requestedEngine;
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
  storage.updateData(todoListCollection);
  showCollection(activeRenderer(todoListCollection));
};

/**
 * Adds events to DOM elements
 */
const attachEvents = () => {

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const target = event.target.closest('[data-action], [data-model="save-json"]');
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
    } else if (model === 'save-json') {
      const editor = document.querySelector('[data-model="todo-list-collection-json"]');
      todoListCollection = JSON.parse(editor.innerText);
    } else {
      return;
    }

    updateUI();
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (target.getAttribute('data-model') === 'todo-list-name') {
      const todoListId = getTodoListId(target);
      todoListCollection[todoListId].name = target.textContent;
    }
  });

  document.addEventListener('change', function (event) {
    const target = event.target;
    const dataModel = target.getAttribute('data-model');

    if (dataModel === 'rendering-engine') {
      switchRenderer(target.value);
    }
  });
};

const initialize = () => {
  attachEvents();
  switchRenderer('ejs');
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
  initialize();
}
