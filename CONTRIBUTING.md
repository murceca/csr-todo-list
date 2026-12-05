# Contributing to csr-todo-list

Thanks for your interest! This project is a zero-build, client-side to-do list manager and template-engine benchmark. Bug reports, new engines, accessibility fixes, docs improvements, and ideas are all welcome.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- **Report a bug** or **request a feature** using the [issue forms](https://github.com/murceca/csr-todo-list/issues/new/choose).
- **Add a template engine or UI library** to the preview and benchmark (see [Adding an engine](#adding-an-engine)).
- **Improve docs, accessibility, or tests.**
- **Share benchmark results** from your browser/device (use **Export JSON** on the benchmark page).

If you plan a larger change, please open an issue first so we can agree on the approach.

## Local setup

You need Node.js 22.12 or newer and Python 3 (any static file server works).

```sh
git clone https://github.com/murceca/csr-todo-list.git
cd csr-todo-list
npm install
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`. The browser needs network access to load the template engines from CDNs. There is no build step.

## Before you open a pull request

1. Create a branch from the latest `main` (for example `feat/add-my-engine` or `fix/undo-focus`). Please do not push to `main` directly.
2. Run the checks that CI runs:

   ```sh
   npm run lint
   npm test
   npx playwright install chromium   # first time only
   npm run smoke
   git diff --check
   ```

3. Check the affected flows in a browser and look at the console for errors. The README has a list of smoke checks.
4. Update `README.md` in the same pull request if behavior, setup, dependencies, or verification steps change.
5. Use synthetic data only. This is a public repository.

## Project rules

These keep the app working on GitHub Pages and keep saved data compatible:

- **Static hosting:** keep the app deployable at `https://murceca.github.io/csr-todo-list/`. Use relative URLs for scripts, styles, assets, and fetched templates, and keep `.nojekyll`.
- **Cache busting:** when a change touches CSS, browser modules, or templates, bump the shared `?v=` number in `index.html`, `benchmark.html`, and the module imports.
- **Saved data:** keep the `todoListCollection` localStorage key and the JSON format: an array of `{ name, items }` objects, where each item is `{ text, checked }`.
- **Escaping:** user-entered text (list names, item text, and the JSON editor contents) must stay escaped in rendered HTML.
- **DOM hooks:** keep `data-action`, `data-model`, and index attributes aligned between the event handlers and the templates. List and item IDs are array indexes.
- **No build tooling:** the app stays plain HTML, CSS, and ES modules. Dev dependencies (ESLint, Playwright) are only for checks.

## Adding an engine

Every engine renders the same collection into the same markup, so the preview and the benchmark stay comparable.

1. **Create the template** in `templates/`:
   - String engines use `templates/todo-list-collection.<extension>` (see the `.ejs`, `.mustache`, `.eta`, `.liquid`, `.nunjucks`, and `.hbs` files).
   - DOM libraries use `templates/todo-list-collection.<name>.js` and export `buildTemplate`, `mountTemplate`, and `renderCollection` (see `todo-list-collection.lit.js`).
   - Copy the markup of an existing template exactly: the `data-action`, `data-model`, `data-item-index`, `data-todo-list-id`, `data-task-progress`, and `data-task-empty` hooks, the empty-list message, and the task entry form.
   - Escape user text, and render checked tasks with `checked`.
2. **Register it** in `availableRenderingOptions` in `javascript/render.js` with a `name`, a `file`, and either `compile` and `render` functions (string engines) or `isModule: true` (DOM libraries).
3. **Load the library:**
   - For global-script engines, add a CDN `<script>` with an `integrity` (SRI) hash and `crossorigin="anonymous"` to both `index.html` and `benchmark.html`, and add the global name to `globals` in `.eslintrc.cjs`.
   - For ES-module libraries, import them by URL inside the template module.
4. **Add it to the smoke test:** add the engine key to the list in `tests/smoke.mjs`.
5. **Update docs:** list it in `README.md` (highlights, rendering templates, and smoke check 5) and mention it in your pull request.
6. **Check the benchmark:** open `benchmark.html`, confirm the engine appears in the **Engines** list, and run it at 20, 200, and 2,000 tasks. Compare escaping, empty lists, and checked tasks with an existing engine.

## Commit and pull request style

- Keep pull requests focused: one feature or fix each.
- Write short, imperative commit messages, for example `feat: add Pug adapter` or `fix: keep focus after undo`.
- Describe what changed and how you verified it. The pull request template has a checklist.

## Questions

Open an issue or start a discussion if something is unclear. Thank you for helping!
