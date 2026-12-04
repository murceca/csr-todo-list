import React from 'https://esm.sh/react@19.0.0';
import { flushSync } from 'https://esm.sh/react-dom@19.0.0';
import { createRoot } from 'https://esm.sh/react-dom@19.0.0/client';
import htm from 'https://esm.sh/htm@3.1.1';

const html = htm.bind(React.createElement);
const roots = new WeakMap();

export const buildTemplate = (todoListCollection) => html`
  <${React.Fragment}>
    ${todoListCollection.length === 0
      ? html`<p className="empty-state">No lists yet. Select New list to get started.</p>`
      : todoListCollection.map((todoList, todoListId) => html`
        <article className="todo-list" key=${todoListId}>
          <header className="todo-list-header">
            <h3><span contentEditable="plaintext-only" suppressContentEditableWarning=${true} role="textbox" aria-label="List name"
              data-todo-list-id=${todoListId} data-model="todo-list-name">${todoList.name}</span></h3>
            <button type="button" className="button button-icon" data-action="remove-todo-list"
              aria-label="Delete list" title="Delete list">×</button>
          </header>
          <p className="task-progress" data-task-progress=${true}></p>
          <ul className="todo-list-items">
            ${todoList.items.map((item, index) => html`
              <li className="todo-item" data-item-index=${index} key=${index}>
                <input type="checkbox" data-model="todo-item-checked" aria-label=${`Complete ${item.text}`} checked=${item.checked} readOnly=${true} />
                <span contentEditable="plaintext-only" suppressContentEditableWarning=${true} role="textbox" aria-label="Task text"
                  data-model="todo-item-text">${item.text}</span>
                <button type="button" className="button button-icon" data-action="remove-todo-list-item"
                  data-todo-list-item-id=${index} aria-label="Delete task" title="Delete task">×</button>
              </li>
            `)}
          </ul>
          <p className="task-empty" data-task-empty=${true} hidden=${todoList.items.length > 0}>${todoList.items.length === 0 ? 'No tasks yet.' : ''}</p>
          <footer className="todo-list-footer">
            <form className="task-entry" data-task-entry=${true} data-todo-list-id=${todoListId}>
              <input type="text" name="taskText" data-model="task-draft" aria-label="New task" placeholder="Add a task…" required=${true} />
              <button type="submit" className="button button-quiet">Add task</button>
            </form>
          </footer>
        </article>
      `)}
  <//>
`;

export const mountTemplate = (element, container) => {
  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container, root);
  }
  flushSync(() => {
    root.render(element);
  });
};

export const renderCollection = (todoListCollection, container) => {
  mountTemplate(buildTemplate(todoListCollection), container);
};
