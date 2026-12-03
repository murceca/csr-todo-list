const availableRenderingOptions = {
  ejs: {
    name: 'EJS',
    file: './templates/todo-list-collection.ejs',
    compile: (template) => {
      const compiled = ejs.compile(template);
      return (data) => compiled(data);
    },
    render: (template, data) => ejs.render(template, data)
  },
  mustache: {
    name: 'Mustache',
    file: './templates/todo-list-collection.mustache',
    compile: (template) => {
      Mustache.parse(template);
      return (data) => Mustache.render(template, data);
    },
    render: (template, data) => Mustache.render(template, data)
  },
  nunjucks: {
    name: 'Nunjucks',
    file: './templates/todo-list-collection.nunjucks',
    compile: (template) => {
      const compiled = nunjucks.compile(template);
      return (data) => compiled.render(data);
    },
    render: (template, data) => nunjucks.renderString(template, data)
  },
  handlebars: {
    name: 'Handlebars',
    file: './templates/todo-list-collection.hbs',
    compile: (template) => Handlebars.compile(template),
    render: (template, data) => Handlebars.compile(template)(data)
  }
};

export const renderingOptions = Object.entries(availableRenderingOptions)
  .map(([engine, option]) => [engine, option.name]);

export const fetchTemplate = async (renderingEngine, cacheBust) => {
  const activeRenderingOption = availableRenderingOptions[renderingEngine];
  const templateUrl = new URL(activeRenderingOption.file, document.baseURI);
  templateUrl.search = cacheBust ?? new URL(import.meta.url).search;
  const response = await fetch(templateUrl);
  if (!response.ok) {
    throw new Error(`Could not load ${activeRenderingOption.file} (HTTP ${response.status})`);
  }
  return response.text();
};

export const compileRenderer = (renderingEngine, template) => {
  const compiled = availableRenderingOptions[renderingEngine].compile(template);
  return (todoListCollection) => compiled({ todoListCollection });
};

/**
 * Loads the template source and returns a function that renders the collection.
 */
const loadRenderer = async (renderingEngine) => {
  const template = await fetchTemplate(renderingEngine);
  const activeRenderingOption = availableRenderingOptions[renderingEngine];
  return {
    template,
    render: (todoListCollection) => activeRenderingOption.render(template, { todoListCollection })
  };
};

export default loadRenderer;
