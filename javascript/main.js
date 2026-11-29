import storage from './storage.js';
import render from './render.js';
import { getTodoListId } from './ui-helpers.js';

let renderingEngine;
let todoListCollection = storage.getData();

/**
 * Updates browsers storage and re-renders To-Do lists using selected template engine
 */
const updateUI = () => {
  storage.updateData(todoListCollection);
  render(todoListCollection, '#todo-list-collection-container', renderingEngine);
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
      renderingEngine = event.target.value;
      updateUI();
    }
  });
};

const initialize = () => {
  attachEvents();
  updateUI();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
  initialize();
}
