const availableRenderingOptions = {
  ejs: {
    name: 'EJS',
    file: './templates/todo-list-collection.ejs',
    render: (template, data) => ejs.render(template, data)
  },
  nunjucks: {
    name: 'Nunjucks',
    file: './templates/todo-list-collection.nunjucks',
    render: (template, data) => nunjucks.renderString(template, data)
  },
  handlebars: {
    name: 'Handlebars',
    file: './templates/todo-list-collection.hbs',
    render: (template, data) => Handlebars.compile(template)(data)
  }
};

export const renderingOptions = Object.entries(availableRenderingOptions)
  .map(([engine, option]) => [engine, option.name]);

/**
 * Loads the template source and returns a function that renders the collection.
 */
const loadRenderer = async (renderingEngine) => {
  const activeRenderingOption = availableRenderingOptions[renderingEngine];
  const templateUrl = new URL(activeRenderingOption.file, document.baseURI);
  templateUrl.search = new URL(import.meta.url).search;
  const response = await fetch(templateUrl);
  if (!response.ok) {
    throw new Error(`Could not load ${activeRenderingOption.file} (HTTP ${response.status})`);
  }

  const template = await response.text();
  return {
    template,
    render: (todoListCollection) => activeRenderingOption.render(template, { todoListCollection })
  };
};

export default loadRenderer;
