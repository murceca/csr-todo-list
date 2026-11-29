export const parseCollection = (source) => {
  let collection;
  try {
    collection = JSON.parse(source);
  } catch {
    throw new Error('Enter valid JSON before applying the collection.');
  }
  if (!Array.isArray(collection)) {
    throw new Error('The collection must be a JSON array.');
  }
  collection.forEach((list, listIndex) => {
    if (typeof list?.name !== 'string' || !Array.isArray(list.items)) {
      throw new Error(`List ${listIndex + 1} needs a text name and an items array.`);
    }
    list.items.forEach((item, itemIndex) => {
      if (typeof item?.text !== 'string' || typeof item.checked !== 'boolean') {
        throw new Error(`Item ${itemIndex + 1} in list ${listIndex + 1} needs text and a true or false checked value.`);
      }
    });
  });
  return collection;
};
