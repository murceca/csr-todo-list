import { Index, Show } from 'https://esm.sh/solid-js@1.9.5';
import { createStore, reconcile } from 'https://esm.sh/solid-js@1.9.5/store';
import { render } from 'https://esm.sh/solid-js@1.9.5/web';
import html from 'https://esm.sh/solid-js@1.9.5/html';

const roots = new WeakMap();

const cloneCollection = (todoListCollection) => todoListCollection.map((todoList) => ({
  name: todoList.name,
  items: todoList.items.map((item) => ({
    text: item.text,
    checked: Boolean(item.checked)
  }))
}));

const TodoCollectionView = (props) => html`
  <${Show}
    when=${() => props.lists.length > 0}
    fallback=${() => html`<p class="empty-state">No lists yet. Select New list to get started.</p>`}
  >
    <${Index} each=${() => props.lists}>
      ${(todoList, todoListId) => html`
        <article class="todo-list">
          <header class="todo-list-header">
            <h3><span contenteditable="plaintext-only" role="textbox" aria-label="List name"
              data-todo-list-id=${todoListId} data-model="todo-list-name">${() => todoList().name}</span></h3>
            <button type="button" class="button button-icon" data-action="remove-todo-list"
              aria-label="Delete list" title="Delete list">×</button>
          </header>
          <p class="task-progress" data-task-progress></p>
          <ul class="todo-list-items">
            <${Index} each=${() => todoList().items}>
              ${(item, index) => html`
                <li class="todo-item" data-item-index=${index}>
                  <input type="checkbox" data-model="todo-item-checked"
                    aria-label=${() => `Complete ${item().text}`}
                    prop:checked=${() => item().checked} />
                  <span contenteditable="plaintext-only" role="textbox" aria-label="Task text"
                    data-model="todo-item-text">${() => item().text}</span>
                  <button type="button" class="button button-icon" data-action="remove-todo-list-item"
                    data-todo-list-item-id=${index} aria-label="Delete task" title="Delete task">×</button>
                </li>
              `}
            <//>
          </ul>
          <p class="task-empty" data-task-empty
            hidden=${() => todoList().items.length > 0}>${() => (todoList().items.length === 0 ? 'No tasks yet.' : '')}</p>
          <footer class="todo-list-footer">
            <form class="task-entry" data-task-entry data-todo-list-id=${todoListId}>
              <input type="text" name="taskText" data-model="task-draft" aria-label="New task" placeholder="Add a task…" required />
              <button type="submit" class="button button-quiet">Add task</button>
            </form>
          </footer>
        </article>
      `}
    <//>
  <//>
`;

export const buildTemplate = (todoListCollection) => cloneCollection(todoListCollection);

export const mountTemplate = (snapshot, container) => {
  let root = roots.get(container);
  if (!root) {
    const [state, setState] = createStore({ lists: snapshot });
    const dispose = render(() => html`<${TodoCollectionView} lists=${() => state.lists} />`, container);
    root = { setState, dispose };
    roots.set(container, root);
    return;
  }
  root.setState('lists', reconcile(snapshot));
};

export const renderCollection = (todoListCollection, container) => {
  mountTemplate(buildTemplate(todoListCollection), container);
};
