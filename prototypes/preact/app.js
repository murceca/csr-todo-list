import { h, render } from 'https://esm.sh/preact@10.25.4';
import { useEffect, useRef, useState } from 'https://esm.sh/preact@10.25.4/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
import storage from '../../javascript/storage.js?v=12';
import { parseCollection } from '../../javascript/collection-json.js?v=12';

const html = htm.bind(h);

const formatUndoLabel = (text, fallback) => {
  const trimmed = text.trim();
  if (!trimmed) return fallback;
  return trimmed.length > 40 ? `"${trimmed.slice(0, 39)}…"` : `"${trimmed}"`;
};

function EditableText({ value, onInput, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.textContent !== value) {
      ref.current.textContent = value;
    }
  }, [value]);

  return html`<span
    ...${props}
    ref=${ref}
    contenteditable="plaintext-only"
    role="textbox"
    onInput=${(e) => onInput(e.currentTarget.innerText)}
  />`;
}

function App() {
  const [{ collection: initialCollection, loadError }] = useState(() => storage.getData());
  const [collection, setCollection] = useState(initialCollection);
  const [revision, setRevision] = useState(0);
  const [draftText, setDraftText] = useState(() => JSON.stringify(initialCollection, null, 2));
  const [draftRevision, setDraftRevision] = useState(undefined);
  const [jsonError, setJsonError] = useState('');
  const [storageError, setStorageError] = useState(() =>
    loadError ? 'Could not load the saved collection. Sample lists are shown.' : ''
  );
  const [taskFilter, setTaskFilter] = useState('all');
  const [pendingUndo, setPendingUndo] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [taskDrafts, setTaskDrafts] = useState(() => new WeakMap());

  const fileInputRef = useRef(null);
  const importBtnRef = useRef(null);
  const createListBtnRef = useRef(null);
  const nextFocusRef = useRef(null);

  const commitCollection = (nextCollection, { syncDraft = true } = {}) => {
    const nextRevision = revision + 1;
    setCollection(nextCollection);
    setRevision(nextRevision);
    const saved = storage.updateData(nextCollection);
    setStorageError(
      saved ? '' : 'Could not save to browser storage. Your latest changes are only available in this tab.'
    );
    if (syncDraft && draftRevision === undefined) {
      setDraftText(JSON.stringify(nextCollection, null, 2));
    }
  };

  useEffect(() => {
    if (!nextFocusRef.current) return;
    const fn = nextFocusRef.current;
    nextFocusRef.current = null;
    fn();
  });

  const handleCreateList = () => {
    const next = [...collection, { name: 'New List', items: [] }];
    const newIndex = next.length - 1;
    nextFocusRef.current = () => {
      document.querySelector(`[data-model="todo-list-name"][data-todo-list-id="${newIndex}"]`)?.focus();
    };
    commitCollection(next);
  };

  const handleRemoveList = (listIndex) => {
    const removedList = collection[listIndex];
    const next = collection.filter((_, i) => i !== listIndex);
    setPendingUndo({ type: 'list', list: removedList, index: listIndex });
    nextFocusRef.current = () => createListBtnRef.current?.focus();
    commitCollection(next);
  };

  const handleRemoveItem = (listIndex, itemIndex) => {
    const list = collection[listIndex];
    const removedItem = list.items[itemIndex];
    const updatedList = { ...list, items: list.items.filter((_, i) => i !== itemIndex) };
    const next = collection.map((l, i) => (i === listIndex ? updatedList : l));
    setPendingUndo({ type: 'item', list: updatedList, item: removedItem, index: itemIndex });
    nextFocusRef.current = () => {
      document.querySelector(`[data-task-entry][data-todo-list-id="${listIndex}"] [name="taskText"]`)?.focus();
    };
    commitCollection(next);
  };

  const handleUndo = () => {
    if (!pendingUndo) return;
    const undo = pendingUndo;
    setPendingUndo(null);

    if (undo.type === 'list') {
      const insertIndex = Math.min(undo.index, collection.length);
      const next = [...collection];
      next.splice(insertIndex, 0, undo.list);
      nextFocusRef.current = () => {
        document.querySelector(`[data-model="todo-list-name"][data-todo-list-id="${insertIndex}"]`)?.focus();
      };
      commitCollection(next);
      return;
    }

    const listIndex = collection.indexOf(undo.list);
    if (listIndex === -1) return;
    const targetList = collection[listIndex];
    const insertIndex = Math.min(undo.index, targetList.items.length);
    const nextItems = [...targetList.items];
    nextItems.splice(insertIndex, 0, undo.item);
    const updatedList = { ...targetList, items: nextItems };
    const next = collection.map((l, i) => (i === listIndex ? updatedList : l));

    nextFocusRef.current = () => {
      const card = document.querySelector(`[data-task-entry][data-todo-list-id="${listIndex}"]`)?.closest('.todo-list');
      const row = card?.querySelector(`.todo-item[data-item-index="${insertIndex}"]`);
      if (row && !row.hidden) {
        row.querySelector('[data-model="todo-item-checked"]')?.focus();
      } else {
        card?.querySelector('[name="taskText"]')?.focus();
      }
    };
    commitCollection(next);
  };

  const handleRenameList = (listIndex, name) => {
    const next = collection.map((l, i) => (i === listIndex ? { ...l, name } : l));
    if (pendingUndo?.type === 'item' && pendingUndo.list === collection[listIndex]) {
      setPendingUndo({ ...pendingUndo, list: next[listIndex] });
    }
    commitCollection(next);
  };

  const handleEditItem = (listIndex, itemIndex, text) => {
    const next = collection.map((l, i) => {
      if (i !== listIndex) return l;
      return { ...l, items: l.items.map((item, j) => (j === itemIndex ? { ...item, text } : item)) };
    });
    if (pendingUndo?.type === 'item' && pendingUndo.list === collection[listIndex]) {
      setPendingUndo({ ...pendingUndo, list: next[listIndex] });
    }
    commitCollection(next);
  };

  const handleToggleItem = (listIndex, itemIndex, checked, targetEl) => {
    const hadFocus = document.activeElement === targetEl;
    const next = collection.map((l, i) => {
      if (i !== listIndex) return l;
      return { ...l, items: l.items.map((item, j) => (j === itemIndex ? { ...item, checked } : item)) };
    });
    if (pendingUndo?.type === 'item' && pendingUndo.list === collection[listIndex]) {
      setPendingUndo({ ...pendingUndo, list: next[listIndex] });
    }
    if (hadFocus && ((taskFilter === 'active' && checked) || (taskFilter === 'completed' && !checked))) {
      nextFocusRef.current = () => {
        const card = document.querySelector(`[data-task-entry][data-todo-list-id="${listIndex}"]`)?.closest('.todo-list');
        const nextCheckbox = card?.querySelector('.todo-item:not([hidden]) [data-model="todo-item-checked"]');
        (nextCheckbox ?? card?.querySelector('[name="taskText"]'))?.focus();
      };
    }
    commitCollection(next);
  };

  const handleAddTask = (e, listIndex) => {
    e.preventDefault();
    const input = e.currentTarget.elements.taskText;
    const text = input.value.trim();
    if (!text) {
      input.setCustomValidity('Enter a task before adding it.');
      input.reportValidity();
      return;
    }

    const list = collection[listIndex];
    const updatedList = { ...list, items: [...list.items, { text, checked: false }] };
    const next = collection.map((l, i) => (i === listIndex ? updatedList : l));
    const nextDrafts = new WeakMap();
    collection.forEach((l, i) => {
      if (i !== listIndex && taskDrafts.has(l)) nextDrafts.set(next[i], taskDrafts.get(l));
    });
    setTaskDrafts(nextDrafts);
    if (pendingUndo?.type === 'item' && pendingUndo.list === list) {
      setPendingUndo({ ...pendingUndo, list: updatedList });
    }
    input.value = '';
    nextFocusRef.current = () => {
      document.querySelector(`[data-task-entry][data-todo-list-id="${listIndex}"] [name="taskText"]`)?.focus();
    };
    commitCollection(next);
  };

  const handleApplyJson = () => {
    if (draftRevision === undefined) return;
    if (draftRevision !== revision) {
      setJsonError('The collection changed since you started editing. Copy your draft before resetting it to the latest collection.');
      return;
    }
    try {
      const parsed = parseCollection(draftText);
      setDraftRevision(undefined);
      setJsonError('');
      setPendingUndo(null);
      commitCollection(parsed, { syncDraft: false });
      setDraftText(JSON.stringify(parsed, null, 2));
    } catch (error) {
      setJsonError(error.message);
    }
  };

  const handleResetJson = () => {
    setDraftRevision(undefined);
    setJsonError('');
    setDraftText(JSON.stringify(collection, null, 2));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'todo-lists.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let source;
    try {
      source = await file.text();
    } catch {
      setJsonError('Could not read the selected file. Your current lists were not changed.');
      return;
    }
    try {
      const parsed = parseCollection(source);
      setJsonError('');
      setPendingImport({ fileName: file.name, collection: parsed, revision });
    } catch (error) {
      setJsonError(error.message);
    }
  };

  const handleApplyImport = () => {
    if (!pendingImport) return;
    const imported = pendingImport.collection;
    setPendingImport(null);
    setJsonError('');
    setPendingUndo(null);
    nextFocusRef.current = () => importBtnRef.current?.focus();
    commitCollection(imported);
  };

  const importNotes = [];
  if (pendingImport) {
    if (pendingImport.revision !== revision) {
      importNotes.push('The live collection changed since this file was loaded. Applying this import will replace those changes.');
    }
    if (draftRevision !== undefined) {
      importNotes.push('Your unapplied JSON draft will stay in the editor.');
    }
  }

  return html`
    <main class="workspace">
      <header class="workspace-header">
        <div class="brand">
          <img src="../../logo.svg?v=12" alt="" class="brand-logo" width="48" height="48" />
          <div>
            <h1>To-Do Lists (Preact)</h1>
            <p class="workspace-subtitle">Stage 6 prototype — <a href="../../">Native baseline</a></p>
          </div>
        </div>
        <div class="collection-actions">
          <button type="button" class="button button-quiet" ref=${importBtnRef} onClick=${() => fileInputRef.current?.click()}>Import JSON</button>
          <button type="button" class="button button-quiet" onClick=${handleExportJson}>Export JSON</button>
          <input ref=${fileInputRef} type="file" accept=".json,application/json" hidden onChange=${handleImportFile} />
        </div>
      </header>

      <section class="collection-panel">
        <div class="panel-header">
          <h2><label for="collection-json">JSON</label></h2>
          <div class="collection-actions">
            <button type="button" class="button button-quiet" onClick=${handleResetJson}>Reset draft</button>
            <button type="button" class="button button-primary" onClick=${handleApplyJson}>Apply JSON</button>
          </div>
        </div>
        <textarea
          id="collection-json"
          class="collection-code"
          aria-describedby="json-error"
          spellcheck="false"
          value=${draftText}
          onInput=${(e) => {
            setDraftText(e.currentTarget.value);
            if (draftRevision === undefined) setDraftRevision(revision);
          }}
        ></textarea>
        <div id="json-error" class="collection-error" role="alert">${jsonError}</div>
      </section>

      ${pendingImport && html`
        <section class="import-review" aria-label="Import review">
          <div class="import-review-details">
            <p class="import-review-summary" role="status" aria-live="polite">
              Ready to import "${pendingImport.fileName}" (${pendingImport.collection.length} ${pendingImport.collection.length === 1 ? 'list' : 'lists'}, ${pendingImport.collection.reduce((s, l) => s + l.items.length, 0)} ${pendingImport.collection.reduce((s, l) => s + l.items.length, 0) === 1 ? 'task' : 'tasks'}).
            </p>
            ${importNotes.length > 0 && html`<p class="import-review-note">${importNotes.join(' ')}</p>`}
          </div>
          <div class="import-review-actions">
            <button type="button" class="button button-quiet" onClick=${() => { setPendingImport(null); importBtnRef.current?.focus(); }}>Cancel</button>
            <button type="button" class="button button-primary" onClick=${handleApplyImport}>Apply import</button>
          </div>
        </section>
      `}

      <div id="storage-error" class="collection-error" role="alert">${storageError}</div>

      <section class="task-workspace">
        <header class="task-workspace-header">
          <h2>Tasks</h2>
          <button type="button" class="button button-primary" ref=${createListBtnRef} onClick=${handleCreateList}>
            <span aria-hidden="true">+</span> New list
          </button>
        </header>

        <fieldset class="task-filters">
          <legend class="visually-hidden">Filter tasks</legend>
          ${['all', 'active', 'completed'].map((value) => html`
            <label key=${value}>
              <input type="radio" name="taskFilter" value=${value} checked=${taskFilter === value} onChange=${() => setTaskFilter(value)} />
              <span>${value[0].toUpperCase() + value.slice(1)}</span>
            </label>
          `)}
        </fieldset>

        ${pendingUndo && html`
          <div class="undo-banner">
            <span role="status" aria-live="polite">
              ${pendingUndo.type === 'list'
                ? `Deleted list ${formatUndoLabel(pendingUndo.list.name, 'Untitled list')}.`
                : `Deleted task ${formatUndoLabel(pendingUndo.item.text, 'Untitled item')}.`}
            </span>
            <button type="button" class="button button-quiet" onClick=${handleUndo}>Undo</button>
          </div>
        `}

        <div class="task-grid">
          ${collection.length === 0 && html`<p class="empty-state">No lists yet. Select New list to get started.</p>`}
          ${collection.map((list, listIndex) => {
            const completed = list.items.filter((item) => item.checked).length;
            const visibleItems = list.items.filter((item) =>
              taskFilter === 'all' || (taskFilter === 'active' && !item.checked) || (taskFilter === 'completed' && item.checked)
            );
            return html`
              <article class="todo-list" key=${listIndex}>
                <header class="todo-list-header">
                  <h3>
                    <${EditableText}
                      aria-label="List name"
                      data-todo-list-id=${listIndex}
                      data-model="todo-list-name"
                      value=${list.name}
                      onInput=${(text) => handleRenameList(listIndex, text)}
                    />
                  </h3>
                  <button type="button" class="button button-icon" aria-label="Delete list" title="Delete list" onClick=${() => handleRemoveList(listIndex)}>×</button>
                </header>
                <p class="task-progress">${completed} of ${list.items.length} completed</p>
                <ul class="todo-list-items">
                  ${list.items.map((item, itemIndex) => {
                    const hidden = (taskFilter === 'active' && item.checked) || (taskFilter === 'completed' && !item.checked);
                    return html`
                      <li class="todo-item" data-item-index=${itemIndex} hidden=${hidden} key=${itemIndex}>
                        <input
                          type="checkbox"
                          data-model="todo-item-checked"
                          aria-label=${`Complete ${item.text}`}
                          checked=${item.checked}
                          onChange=${(e) => handleToggleItem(listIndex, itemIndex, e.currentTarget.checked, e.currentTarget)}
                        />
                        <${EditableText}
                          aria-label="Task text"
                          data-model="todo-item-text"
                          value=${item.text}
                          onInput=${(text) => handleEditItem(listIndex, itemIndex, text)}
                        />
                        <button type="button" class="button button-icon" aria-label="Delete task" title="Delete task" onClick=${() => handleRemoveItem(listIndex, itemIndex)}>×</button>
                      </li>
                    `;
                  })}
                </ul>
                <p class="task-empty" hidden=${visibleItems.length > 0}>
                  ${taskFilter === 'all' ? 'No tasks yet.' : `No ${taskFilter} tasks.`}
                </p>
                <footer class="todo-list-footer">
                  <form class="task-entry" data-task-entry data-todo-list-id=${listIndex} onSubmit=${(e) => handleAddTask(e, listIndex)}>
                    <input
                      type="text"
                      name="taskText"
                      aria-label="New task"
                      placeholder="Add a task…"
                      required
                      onInput=${(e) => {
                        taskDrafts.set(list, e.currentTarget.value);
                        e.currentTarget.setCustomValidity('');
                      }}
                      onKeyDown=${(e) => {
                        if (e.key === 'Escape' && !e.isComposing) {
                          taskDrafts.delete(list);
                          e.currentTarget.value = '';
                          e.currentTarget.setCustomValidity('');
                        }
                      }}
                    />
                    <button type="submit" class="button button-quiet">Add task</button>
                  </form>
                </footer>
              </article>
            `;
          })}
        </div>
      </section>
    </main>
  `;
}

render(html`<${App} />`, document.querySelector('#app'));
