import { h, render, Fragment } from 'https://cdn.jsdelivr.net/npm/vue@3.5.13/dist/vue.esm-browser.prod.js';

export const buildTemplate = (todoListCollection) => h(
  Fragment,
  null,
  todoListCollection.length === 0
    ? h('p', { class: 'empty-state' }, 'No lists yet. Select New list to get started.')
    : todoListCollection.map((todoList, todoListId) => h('article', { class: 'todo-list', key: todoListId }, [
      h('header', { class: 'todo-list-header' }, [
        h('h3', null, h('span', {
          contenteditable: 'plaintext-only',
          role: 'textbox',
          'aria-label': 'List name',
          'data-todo-list-id': todoListId,
          'data-model': 'todo-list-name'
        }, todoList.name)),
        h('button', {
          type: 'button',
          class: 'button button-icon',
          'data-action': 'remove-todo-list',
          'aria-label': 'Delete list',
          title: 'Delete list'
        }, '×')
      ]),
      h('p', { class: 'task-progress', 'data-task-progress': '' }),
      h('ul', { class: 'todo-list-items' }, todoList.items.map((item, index) => h('li', {
        class: 'todo-item',
        'data-item-index': index,
        key: index
      }, [
        h('input', {
          type: 'checkbox',
          'data-model': 'todo-item-checked',
          'aria-label': `Complete ${item.text}`,
          checked: item.checked
        }),
        h('span', {
          contenteditable: 'plaintext-only',
          role: 'textbox',
          'aria-label': 'Task text',
          'data-model': 'todo-item-text'
        }, item.text),
        h('button', {
          type: 'button',
          class: 'button button-icon',
          'data-action': 'remove-todo-list-item',
          'data-todo-list-item-id': index,
          'aria-label': 'Delete task',
          title: 'Delete task'
        }, '×')
      ]))),
      h('p', {
        class: 'task-empty',
        'data-task-empty': '',
        hidden: todoList.items.length > 0
      }, todoList.items.length === 0 ? 'No tasks yet.' : ''),
      h('footer', { class: 'todo-list-footer' }, h('form', {
        class: 'task-entry',
        'data-task-entry': '',
        'data-todo-list-id': todoListId
      }, [
        h('input', {
          type: 'text',
          name: 'taskText',
          'data-model': 'task-draft',
          'aria-label': 'New task',
          placeholder: 'Add a task…',
          required: true
        }),
        h('button', { type: 'submit', class: 'button button-quiet' }, 'Add task')
      ]))
    ]))
);

export const mountTemplate = (vnode, container) => {
  render(vnode, container);
};

export const renderCollection = (todoListCollection, container) => {
  mountTemplate(buildTemplate(todoListCollection), container);
};
