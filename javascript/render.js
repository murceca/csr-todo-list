import { initHandlebarsHelpers } from './ui-helpers.js';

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
    render: (templateString, data) => {
      initHandlebarsHelpers();
      const template = Handlebars.compile(templateString);
      return template(data);
    }
  }
};

/**
 * Returns information about available rendering options, and about the active one.
 * @param {string} activeRenderingEngine The name of the active rendering engine (e.g. "ejs", "nunjucks", etc).
 * @returns {Array} Information about available rendering options, and about the active one.
 */
const collectRenderingOptionsInfo = (activeRenderingEngine) => {
  const info = [];
  for (let keyName in availableRenderingOptions) {
    const option = availableRenderingOptions[keyName];
    info.push({
      keyName,
      name: option.name,
      isActive: activeRenderingEngine === keyName
    });
  }
  return info;
};

/**
 * Loads a template and returns a function that renders the latest collection.
 */
const loadRenderer = async (renderingEngine) => {
  const activeRenderingOption = availableRenderingOptions[renderingEngine];
  const response = await fetch(activeRenderingOption.file);
  if (!response.ok) {
    throw new Error(`Could not load ${activeRenderingOption.file} (HTTP ${response.status})`);
  }

  const template = await response.text();
  const renderingOptions = collectRenderingOptionsInfo(renderingEngine);
  return (todoListCollection) => activeRenderingOption.render(template, {
    todoListCollection,
    template,
    renderingOptions
  });
};

export default loadRenderer;
