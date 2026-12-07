let etaEngine;
let liquidEngine;

const getEta = () => (etaEngine ??= new eta.Eta({ autoEscape: true }));
const getLiquid = () => (liquidEngine ??= new liquidjs.Liquid());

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
  eta: {
    name: 'Eta',
    file: './templates/todo-list-collection.eta',
    compile: (template) => {
      const instance = getEta();
      const compiled = instance.compile(template);
      return (data) => compiled.call(instance, data);
    },
    render: (template, data) => getEta().renderString(template, data)
  },
  'lit-html': {
    name: 'lit-html',
    file: './templates/todo-list-collection.lit.js',
    isModule: true
  },
  liquidjs: {
    name: 'LiquidJS',
    file: './templates/todo-list-collection.liquid',
    compile: (template) => {
      const instance = getLiquid();
      const compiled = instance.parse(template);
      return (data) => instance.renderSync(compiled, data);
    },
    render: (template, data) => getLiquid().parseAndRenderSync(template, data)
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
  },
  react: {
    name: 'React',
    file: './templates/todo-list-collection.react.js',
    isModule: true
  },
  vue: {
    name: 'Vue',
    file: './templates/todo-list-collection.vue.js',
    isModule: true
  },
  preact: {
    name: 'Preact',
    file: './templates/todo-list-collection.preact.js',
    isModule: true
  },
  solid: {
    name: 'SolidJS',
    file: './templates/todo-list-collection.solid.js',
    isModule: true
  },
  alpine: {
    name: 'Alpine.js',
    file: './templates/todo-list-collection.alpine.js',
    isModule: true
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

export const compileRenderer = async (renderingEngine, template) => {
  const activeRenderingOption = availableRenderingOptions[renderingEngine];
  if (activeRenderingOption.isModule) {
    const moduleUrl = new URL(activeRenderingOption.file, document.baseURI);
    moduleUrl.search = new URL(import.meta.url).search;
    const { buildTemplate, mountTemplate } = await import(moduleUrl.href);
    return {
      generate: (todoListCollection) => buildTemplate(todoListCollection),
      mount: (container, generated) => mountTemplate(generated, container)
    };
  }
  const compiled = activeRenderingOption.compile(template);
  return {
    generate: (todoListCollection) => compiled({ todoListCollection }),
    mount: (container, generated) => { container.innerHTML = generated; }
  };
};

/**
 * Loads the template source and returns render/mount functions for the collection.
 */
const loadRenderer = async (renderingEngine) => {
  const template = await fetchTemplate(renderingEngine);
  const activeRenderingOption = availableRenderingOptions[renderingEngine];
  if (activeRenderingOption.isModule) {
    const moduleUrl = new URL(activeRenderingOption.file, document.baseURI);
    moduleUrl.search = new URL(import.meta.url).search;
    const { renderCollection } = await import(moduleUrl.href);
    return {
      template,
      mount: (container, todoListCollection) => renderCollection(todoListCollection, container)
    };
  }

  const render = (todoListCollection) => activeRenderingOption.render(template, { todoListCollection });
  return {
    template,
    render,
    mount: (container, todoListCollection) => { container.innerHTML = render(todoListCollection); }
  };
};

export default loadRenderer;
