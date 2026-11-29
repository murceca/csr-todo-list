import { parseCollection } from './collection-json.js?v=2';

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
      name: 'Shopping list',
      items: [{
        text: 'White shirt',
        checked: true
      },
      {
        text: 'Buy wide hat',
        checked: false
      }]
    },
    {
      name: 'Grocery store',
      items: [{
        text: 'Buy 2 bottles of milk',
        checked: false
      },
      {
        text: 'Eggs',
        checked: false
      }]
    },
    {
      name: 'Plan for Wednesday',
      items: [{
        text: 'English lesson',
        checked: false
      }]
    },
    {
      name: 'Home',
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
