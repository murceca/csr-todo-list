import { parseCollection } from './collection-json.js?v=14';

/**
 * Retrieves To-Do lists data from browser's storage if it's not empty.
 * Otherwise, returns default data.
 * @returns {{collection: Array, loadError: boolean}} The collection and whether storage could be read.
 */
const getData = () => {
  let todoListCollection;
  let loadError = false;
  try {
    todoListCollection = localStorage.getItem('todoListCollection');
    if (todoListCollection !== null) {
      todoListCollection = parseCollection(todoListCollection);
    }
  } catch(error) {
    todoListCollection = undefined;
    loadError = true;
    console.error(error);
  }

  if (!todoListCollection) {
    todoListCollection = [{
      name: 'Today',
      items: [{
        text: "Reply to Alex's email",
        checked: true
      },
      {
        text: 'Pick up coffee beans',
        checked: false
      },
      {
        text: '30-minute walk',
        checked: false
      }]
    },
    {
      name: 'Groceries',
      items: [{
        text: 'Sourdough bread',
        checked: true
      },
      {
        text: 'Oat milk',
        checked: false
      },
      {
        text: 'Fresh berries',
        checked: false
      }]
    },
    {
      name: 'Weekend',
      items: [{
        text: 'Water the plants',
        checked: true
      },
      {
        text: 'Read two chapters',
        checked: false
      }]
    },
    {
      name: 'Someday',
      items: []
    }];
  }
  return { collection: todoListCollection, loadError };
};

/**
 * Updates data in browser's storage
 * @param {Array} todoListCollection A collection of To-do lists.
 */
const updateData = (todoListCollection) => {
  try {
    localStorage.setItem('todoListCollection', JSON.stringify(todoListCollection));
    return true;
  } catch(error) {
    console.error(error);
    return false;
  }
};

export default {
  getData,
  updateData
};
