import storage from './storage.js?v=21';
import loadRenderer, { renderingOptions } from './render.js?v=21';
import { getTodoListId } from './ui-helpers.js?v=21';
import { parseCollection } from './collection-json.js?v=21';

let previewEngine;
let previewRenderer;
let workspaceRenderer;
let rendererRequest = 0;
const { collection, loadError } = storage.getData();
let todoListCollection = collection;
let collectionRevision = 0;
let draftRevision;
let taskFilter = 'all';
let pendingUndo = null;
let pendingImport = null;
const taskDrafts = new WeakMap();

const jsonEditor = () => document.querySelector('[data-model="todo-list-collection-json"]');

const persistCollection = () => {
  collectionRevision++;
  if (pendingImport) syncImportReview();
  renderPreview();
  const saved = storage.updateData(todoListCollection);
  document.querySelector('#storage-error').textContent = saved
    ? ''
    : 'Could not save to browser storage. Your latest changes are only available in this tab.';
};

const syncJsonEditor = () => {
  const editor = jsonEditor();
  if (draftRevision === undefined) {
    editor.value = JSON.stringify(todoListCollection, null, 2);
  }
};

const setJsonError = (message) => {
  document.querySelector('#json-error').textContent = message;
};

const formatUndoLabel = (text, fallback) => {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  return trimmed.length > 40 ? `"${trimmed.slice(0, 39)}…"` : `"${trimmed}"`;
};

const syncUndoBanner = () => {
  const banner = document.querySelector('[data-undo-banner]');
  const message = document.querySelector('[data-undo-message]');
  if (!pendingUndo) {
    banner.hidden = true;
    message.textContent = '';
    return;
  }

  message.textContent = pendingUndo.type === 'list'
    ? `Deleted list ${formatUndoLabel(pendingUndo.list.name, 'Untitled list')}.`
    : `Deleted task ${formatUndoLabel(pendingUndo.item.text, 'Untitled item')}.`;
  banner.hidden = false;
};

const clearUndo = () => {
  pendingUndo = null;
  syncUndoBanner();
};

const syncImportReview = () => {
  const banner = document.querySelector('[data-import-review]');
  const summary = document.querySelector('[data-import-summary]');
  const note = document.querySelector('[data-import-note]');
  if (!pendingImport) {
    banner.hidden = true;
    summary.textContent = '';
    note.textContent = '';
    note.hidden = true;
    return;
  }

  const listCount = pendingImport.collection.length;
  const taskCount = pendingImport.collection.reduce((sum, list) => sum + list.items.length, 0);
  summary.textContent = `Ready to import "${pendingImport.fileName}" (${listCount} ${listCount === 1 ? 'list' : 'lists'}, ${taskCount} ${taskCount === 1 ? 'task' : 'tasks'}).`;

  const notes = [];
  if (pendingImport.revision !== collectionRevision) {
    notes.push('The live collection changed since this file was loaded. Applying this import will replace those changes.');
  }
  if (draftRevision !== undefined) {
    notes.push('Your unapplied JSON draft will stay in the editor.');
  }
  note.textContent = notes.join(' ');
  note.hidden = notes.length === 0;
  banner.hidden = false;
};

const exportCollection = () => {
  const json = JSON.stringify(todoListCollection, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'todo-lists.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

const importCollectionFile = async (file) => {
  let source;
  try {
    source = await file.text();
  } catch (error) {
    setJsonError('Could not read the selected file. Your current lists were not changed.');
    console.error(error);
    return;
  }

  let importedCollection;
  try {
    importedCollection = parseCollection(source);
  } catch (error) {
    setJsonError(error.message);
    return;
  }

  setJsonError('');
  pendingImport = {
    fileName: file.name,
    collection: importedCollection,
    revision: collectionRevision
  };
  syncImportReview();
};

const findCardByListId = (listId) =>
  document.querySelector(`[data-task-entry][data-todo-list-id="${listId}"]`)?.closest('.todo-list');

const findItem = (target) => {
  const row = target.closest('[data-item-index]');
  const name = target.closest('.todo-list')?.querySelector('[data-model="todo-list-name"]');
  if (!row || !name) return;
  return todoListCollection[getTodoListId(name)]?.items[row.dataset.itemIndex];
};

const updateTaskView = (card) => {
  const rows = card.querySelectorAll('.todo-item');
  let completed = 0;
  let visible = 0;
  for (const row of rows) {
    const checked = row.querySelector('[data-model="todo-item-checked"]').checked;
    if (checked) completed++;
    row.hidden = (taskFilter === 'active' && checked) || (taskFilter === 'completed' && !checked);
    if (!row.hidden) visible++;
  }

  const progress = card.querySelector('[data-task-progress]');
  const summary = `${completed} of ${rows.length} completed`;
  if (progress.textContent !== summary) progress.textContent = summary;

  const empty = card.querySelector('[data-task-empty]');
  empty.hidden = visible > 0;
  if (!empty.hidden) {
    empty.textContent = taskFilter === 'all' ? 'No tasks yet.' : `No ${taskFilter} tasks.`;
  }
};

const renderPreview = () => {
  if (!previewRenderer) return;
  const preview = document.querySelector('#template-preview');
  let content = preview.querySelector('.template-preview-content');
  if (!content) {
    content = document.createElement('div');
    content.className = 'template-preview-content';
    content.inert = true;
    preview.replaceChildren(content);
  }
  previewRenderer(content, todoListCollection);
  for (const card of content.querySelectorAll('.todo-list')) {
    const rows = card.querySelectorAll('.todo-item');
    let completed = 0;
    for (const row of rows) {
      if (row.querySelector('[data-model="todo-item-checked"]')?.checked) completed++;
    }
    const progress = card.querySelector('[data-task-progress]');
    if (progress) progress.textContent = `${completed} of ${rows.length} completed`;

    const empty = card.querySelector('[data-task-empty]');
    if (empty) {
      empty.hidden = rows.length > 0;
      if (!empty.hidden) empty.textContent = 'No tasks yet.';
    }
  }
};

const showCollection = (collection) => {
  const container = document.querySelector('#todo-list-collection-container');
  workspaceRenderer(container, collection);
  for (const form of container.querySelectorAll('[data-task-entry]')) {
    const list = todoListCollection[getTodoListId(form)];
    form.elements.taskText.value = taskDrafts.get(list) ?? '';
  }
  container.querySelectorAll('.todo-list').forEach(updateTaskView);
};

const switchRenderer = async (engine) => {
  const request = ++rendererRequest;
  const errorMessage = document.querySelector('#renderer-error');
  errorMessage.textContent = '';

  try {
    const { mount, template } = await loadRenderer(engine);
    if (request !== rendererRequest) return;

    previewRenderer = mount;
    previewEngine = engine;
    document.querySelector('#template-source').textContent = template;
    document.querySelector('#template-preview').replaceChildren();
    renderPreview();
  } catch (error) {
    if (request !== rendererRequest) return;

    const selector = document.querySelector('[data-model="rendering-engine"]');
    if (previewEngine) selector.value = previewEngine;
    errorMessage.textContent = previewRenderer
      ? 'Could not switch preview templates. The previous preview renderer is still active.'
      : 'Could not load the template preview. Choose another engine or reload the page.';
    console.error(error);
  }
};

const setPreviewMode = (mode) => {
  const isSource = mode === 'source';
  document.querySelector('#template-preview').hidden = isSource;
  document.querySelector('#template-source').hidden = !isSource;
  for (const button of document.querySelectorAll('[data-preview-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.previewMode === mode));
  }
};

/**
 * Updates browsers storage and re-renders To-Do lists using the workspace renderer
 */
const updateUI = () => {
  persistCollection();
  if (workspaceRenderer) showCollection(todoListCollection);
  syncJsonEditor();
};

/**
 * Adds events to DOM elements
 */
const attachEvents = () => {

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const target = event.target.closest('[data-action], [data-preview-mode], [data-model="save-json"], [data-model="reset-json"], [data-model="import-json"], [data-model="export-json"]');
    if (!target) return;

    if (target.dataset.previewMode) {
      setPreviewMode(target.dataset.previewMode);
      return;
    }

    const { action, model, todoListItemId } = target.dataset;
    const restoreFocus = document.activeElement === target;
    let nextFocus;
    if (action === 'create-todo-list') {
      todoListCollection.push({ name: 'New List', items: [] });
      nextFocus = `[data-model="todo-list-name"][data-todo-list-id="${todoListCollection.length - 1}"]`;
    } else if (action === 'remove-todo-list' || action === 'remove-todo-list-item') {
      const listName = target.closest('.todo-list')?.querySelector('[data-model="todo-list-name"]');
      if (!listName) return;

      const listId = getTodoListId(listName);
      const todoList = todoListCollection[listId];
      if (!todoList) return;

      if (action === 'remove-todo-list') {
        const [removedList] = todoListCollection.splice(listId, 1);
        pendingUndo = { type: 'list', list: removedList, index: listId };
        syncUndoBanner();
        nextFocus = '[data-action="create-todo-list"]';
      } else {
        const itemId = Number(todoListItemId);
        if (!Number.isInteger(itemId) || itemId < 0 || itemId >= todoList.items.length) return;
        const [removedItem] = todoList.items.splice(itemId, 1);
        pendingUndo = { type: 'item', list: todoList, item: removedItem, index: itemId };
        syncUndoBanner();
        nextFocus = `[data-task-entry][data-todo-list-id="${listId}"] [name="taskText"]`;
      }
    } else if (action === 'undo-delete') {
      if (!pendingUndo) return;
      const undo = pendingUndo;
      clearUndo();

      if (undo.type === 'list') {
        const insertIndex = Math.min(undo.index, todoListCollection.length);
        todoListCollection.splice(insertIndex, 0, undo.list);
        nextFocus = `[data-model="todo-list-name"][data-todo-list-id="${insertIndex}"]`;
      } else {
        const listId = todoListCollection.indexOf(undo.list);
        if (listId === -1) return;
        const insertIndex = Math.min(undo.index, undo.list.items.length);
        undo.list.items.splice(insertIndex, 0, undo.item);
        nextFocus = () => {
          const card = findCardByListId(listId);
          const restoredRow = card?.querySelector(`.todo-item[data-item-index="${insertIndex}"]`);
          return restoredRow && !restoredRow.hidden
            ? restoredRow.querySelector('[data-model="todo-item-checked"]')
            : card?.querySelector('[name="taskText"]');
        };
      }
    } else if (action === 'apply-import') {
      if (!pendingImport) return;
      todoListCollection = pendingImport.collection;
      pendingImport = null;
      syncImportReview();
      setJsonError('');
      clearUndo();
      nextFocus = '[data-model="import-json"]';
    } else if (action === 'cancel-import') {
      pendingImport = null;
      syncImportReview();
      if (restoreFocus) document.querySelector('[data-model="import-json"]')?.focus();
      return;
    } else if (model === 'import-json') {
      const input = document.querySelector('[data-model="import-json-file"]');
      input.value = '';
      input.click();
      return;
    } else if (model === 'export-json') {
      exportCollection();
      return;
    } else if (model === 'reset-json') {
      draftRevision = undefined;
      setJsonError('');
      syncJsonEditor();
      if (pendingImport) syncImportReview();
  renderPreview();
      return;
    } else if (model === 'save-json') {
      if (draftRevision === undefined) return;
      if (draftRevision !== collectionRevision) {
        setJsonError('The collection changed since you started editing. Copy your draft before resetting it to the latest collection.');
        return;
      }
      try {
        todoListCollection = parseCollection(jsonEditor().value);
        clearUndo();
      } catch (error) {
        setJsonError(error.message);
        return;
      }
      draftRevision = undefined;
      setJsonError('');
    } else {
      return;
    }

    updateUI();
    if (restoreFocus && nextFocus) {
      const focusEl = typeof nextFocus === 'function' ? nextFocus() : document.querySelector(nextFocus);
      focusEl?.focus();
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.matches('[data-task-entry]')) return;
    event.preventDefault();

    const listId = getTodoListId(form);
    const list = todoListCollection[listId];
    if (!list) return;

    const input = form.elements.taskText;
    const text = input.value.trim();
    if (!text) {
      input.setCustomValidity('Enter a task before adding it.');
      input.reportValidity();
      return;
    }

    taskDrafts.delete(list);
    list.items.push({ text, checked: false });
    updateUI();
    document.querySelector(`[data-task-entry][data-todo-list-id="${listId}"] [name="taskText"]`)?.focus();
  });

  document.addEventListener('keydown', (event) => {
    const input = event.target;
    if (event.key !== 'Escape' || event.isComposing || input.dataset.model !== 'task-draft') return;

    const list = todoListCollection[getTodoListId(input.form)];
    taskDrafts.delete(list);
    input.value = '';
    input.setCustomValidity('');
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    const model = target.dataset.model;
    if (model === 'todo-list-collection-json') {
      draftRevision ??= collectionRevision;
      if (pendingImport) syncImportReview();
  renderPreview();
      return;
    }
    if (model === 'task-draft') {
      const list = todoListCollection[getTodoListId(target.form)];
      if (list) taskDrafts.set(list, target.value);
      target.setCustomValidity('');
      return;
    }
    if (model === 'todo-list-name') {
      const todoListId = getTodoListId(target);
      todoListCollection[todoListId].name = target.innerText;
    } else if (model === 'todo-item-text') {
      const item = findItem(target);
      if (!item) return;
      item.text = target.innerText;
      target.closest('[data-item-index]').querySelector('[data-model="todo-item-checked"]')
        .setAttribute('aria-label', `Complete ${item.text}`);
    } else {
      return;
    }
    persistCollection();
    syncJsonEditor();
  });

  document.addEventListener('change', function (event) {
    const target = event.target;
    const dataModel = target.getAttribute('data-model');

    if (target.name === 'taskFilter') {
      taskFilter = target.value;
      document.querySelectorAll('#todo-list-collection-container .todo-list').forEach(updateTaskView);
    } else if (dataModel === 'rendering-engine') {
      switchRenderer(target.value);
    } else if (dataModel === 'import-json-file') {
      const file = target.files?.[0];
      target.value = '';
      if (!file) return;
      importCollectionFile(file);
    } else if (dataModel === 'todo-item-checked') {
      const item = findItem(target);
      if (!item) return;
      item.checked = target.checked;
      persistCollection();
      syncJsonEditor();
      const card = target.closest('.todo-list');
      const hadFocus = document.activeElement === target;
      updateTaskView(card);
      if (hadFocus && target.closest('.todo-item').hidden) {
        const next = card.querySelector('.todo-item:not([hidden]) [data-model="todo-item-checked"]')
          ?? card.querySelector('[name="taskText"]');
        next.focus();
      }
    }
  });
};

const initialize = async () => {
  if (loadError) {
    document.querySelector('#storage-error').textContent = 'Could not load the saved collection. Sample lists are shown.';
  }
  const selector = document.querySelector('[data-model="rendering-engine"]');
  for (const [engine, label] of renderingOptions) {
    selector.add(new Option(label, engine));
  }
  syncJsonEditor();
  attachEvents();
  switchRenderer(selector.value);

  try {
    const { mount } = await loadRenderer('lit-html').catch(() => loadRenderer('ejs'));
    workspaceRenderer = mount;
    showCollection(todoListCollection);
  } catch (error) {
    document.querySelector('#renderer-error').textContent ||= 'Could not load the to-do list. Reload the page.';
    console.error(error);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
  initialize();
}
