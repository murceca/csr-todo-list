import { Fragment, h, render } from 'https://esm.sh/preact@10.25.4';
import htm from 'https://esm.sh/htm@3.1.1';

const html = htm.bind(h);

export const buildTemplate = (todoListCollection) => html`
  <${Fragment}>
    ${todoListCollection.length === 0
      ? html`<p class="empty-state">No lists yet. Select New list to get started.</p>`
      : todoListCollection.map((todoList, todoListId) => html`
        <article class="todo-list" key=${todoListId}>
          <header class="todo-list-header">
            <h3><span contenteditable="plaintext-only" role="textbox" aria-label="List name"
              data-todo-list-id=${todoListId} data-model="todo-list-name">${todoList.name}</span></h3>
            <button type="button" class="button button-icon" data-action="remove-todo-list"
              aria-label="Delete list" title="Delete list">×</button>
          </header>
          <p class="task-progress" data-task-progress></p>
          <ul class="todo-list-items">
            ${todoList.items.map((item, index) => html`
              <li class="todo-item" data-item-index=${index} key=${index}>
                <input type="checkbox" data-model="todo-item-checked" aria-label=${`Complete ${item.text}`} checked=${item.checked} />
                <span contenteditable="plaintext-only" role="textbox" aria-label="Task text"
                  data-model="todo-item-text">${item.text}</span>
                <button type="button" class="button button-icon" data-action="remove-todo-list-item"
                  data-todo-list-item-id=${index} aria-label="Delete task" title="Delete task">×</button>
              </li>
            `)}
          </ul>
          <p class="task-empty" data-task-empty hidden=${todoList.items.length > 0}>${todoList.items.length === 0 ? 'No tasks yet.' : ''}</p>
          <footer class="todo-list-footer">
            <form class="task-entry" data-task-entry data-todo-list-id=${todoListId}>
              <input type="text" name="taskText" data-model="task-draft" aria-label="New task" placeholder="Add a task…" required />
              <button type="submit" class="button button-quiet">Add task</button>
            </form>
          </footer>
        </article>
      `)}
  <//>
`;

export const mountTemplate = (vnode, container) => {
  render(vnode, container);
};

export const renderCollection = (todoListCollection, container) => {
  mountTemplate(buildTemplate(todoListCollection), container);
};
