# AGENTS.md

## Project overview

This repository is a static, client-side to-do list manager and template-engine demo. The UI includes a JSON editor and a preview of the selected template. EJS is the default renderer. The renderer selector also lists Nunjucks and Handlebars.

## Repository map

- `index.html` contains the shared JSON and template panels and loads the template engines from CDNs. `main.css` contains app styles.
- `javascript/main.js` starts the app, handles delegated DOM events, and coordinates persistence and rendering.
- `javascript/render.js` loads the selected template and renders the task list. `javascript/ui-helpers.js` contains list index lookup.
- `javascript/storage.js` reads and writes browser storage and defines the sample data.
- `templates/` contains one collection template per renderer.
- `.eslintrc.js` is the legacy ESLint config. There is no package manifest or build command. `tests/` contains Node.js tests for JSON validation.

## Run and verify

Serve the repository root over HTTP so the browser can load ES modules and fetch templates. With Python 3 installed, run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. The CDN scripts require network access.

For UI or state changes, check the affected flows in a browser and inspect the console. Exercise list and item creation and removal, editing, checkbox changes, JSON saves, renderer switching, and reload persistence as applicable. For template changes, check the same interaction in each affected renderer.

## GitHub Pages compatibility

- Keep the app deployable as a static GitHub Pages project at [murceca.github.io/csr-todo-list/](https://murceca.github.io/csr-todo-list/). Preserve that public URL and keep the published app usable on a static host.
- Use relative URLs or configure the build base as `/csr-todo-list/` for scripts, styles, assets, and fetched templates. Any future build must produce static output with an `index.html` at the publishing root.
- When a release changes the app's CSS, browser modules, or templates, update the shared `?v=` release number in `index.html` and the browser module imports. Template requests inherit the version from the renderer module.
- When changing paths, build tooling, or hosting configuration, serve the publishable files under `/csr-todo-list/` and verify that the page, styles, JavaScript modules, and template requests load successfully before opening or updating the PR.

## Compatibility and conventions

- Review `README.md` with every change. Update it in the same change whenever behavior, setup, dependencies, or verification steps change.
- Keep `data-action`, `data-model`, and index attributes aligned between the event handlers and templates. The current list and item IDs are array indexes.
- Preserve compatibility with the `todoListCollection` localStorage key and JSON editor format. The collection is an array of `{ name, items }` objects, with items shaped as `{ text, checked }`.
- Keep user-entered values escaped in rendered HTML, including list names, item text, and the JSON editor contents.

## Modernization starting points

1. Evaluate a browser-compatible adapter for the retained Pug template before returning it to the selector.
2. Add completion counts and task filters, then verify edit and delete actions while a list is filtered.
3. Establish reproducible linting and automated browser smoke checks as dependencies and tooling are modernized.
