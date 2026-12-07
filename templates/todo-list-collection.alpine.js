import Alpine from 'https://esm.sh/alpinejs@3.14.9';

let currentCollection = [];
let alpineStarted = false;
const mountedContainers = new WeakSet();

const templateMarkup = `
  <div style="display: contents" x-data="todoCollection">
    <template x-if="todoListCollection.length === 0">
      <p class="empty-state">No lists yet. Select New list to get started.</p>
    </template>
    <template x-for="(todoList, todoListId) in todoListCollection" :key="todoListId">
      <article class="todo-list">
        <header class="todo-list-header">
          <h3><span contenteditable="plaintext-only" role="textbox" aria-label="List name"
            :data-todo-list-id="todoListId" data-model="todo-list-name" x-text="todoList.name"></span></h3>
          <button type="button" class="button button-icon" data-action="remove-todo-list"
            aria-label="Delete list" title="Delete list">&times;</button>
        </header>
        <p class="task-progress" data-task-progress></p>
        <ul class="todo-list-items">
          <template x-for="(item, index) in todoList.items" :key="index">
            <li class="todo-item" :data-item-index="index">
              <input type="checkbox" data-model="todo-item-checked"
                :aria-label="'Complete ' + item.text" :checked="item.checked">
              <span contenteditable="plaintext-only" role="textbox" aria-label="Task text"
                data-model="todo-item-text" x-text="item.text"></span>
              <button type="button" class="button button-icon" data-action="remove-todo-list-item"
                :data-todo-list-item-id="index" aria-label="Delete task" title="Delete task">&times;</button>
            </li>
          </template>
        </ul>
        <p class="task-empty" data-task-empty :hidden="todoList.items.length > 0"
          x-text="todoList.items.length === 0 ? 'No tasks yet.' : ''"></p>
        <footer class="todo-list-footer">
          <form class="task-entry" data-task-entry :data-todo-list-id="todoListId">
            <input type="text" name="taskText" data-model="task-draft" aria-label="New task" placeholder="Add a task…" required>
            <button type="submit" class="button button-quiet">Add task</button>
          </form>
        </footer>
      </article>
    </template>
  </div>
`;

const ensureAlpine = () => {
  if (alpineStarted) return;
  alpineStarted = true;
  Alpine.data('todoCollection', () => ({
    todoListCollection: currentCollection
  }));
  Alpine.start();
};

export const buildTemplate = (todoListCollection) => todoListCollection.map((todoList) => ({
  name: todoList.name,
  items: todoList.items.map((item) => ({
    text: item.text,
    checked: Boolean(item.checked)
  }))
}));

export const mountTemplate = (snapshot, container) => {
  ensureAlpine();
  if (mountedContainers.has(container)) {
    Alpine.destroyTree(container);
  } else {
    mountedContainers.add(container);
  }
  currentCollection = snapshot;
  container.innerHTML = templateMarkup;
  Alpine.initTree(container);
};

export const renderCollection = (todoListCollection, container) => {
  mountTemplate(buildTemplate(todoListCollection), container);
};
