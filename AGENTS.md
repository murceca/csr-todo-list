# AGENTS.md

## Project overview

This repository is a static, client-side to-do list manager and template-engine demo. The UI includes a JSON editor and a preview of the selected template. EJS is the default renderer. The renderer selector also lists Nunjucks, Handlebars, and Pug.

## Repository map

- `index.html` is the browser entry point and loads Bootstrap and the template engines from CDNs. `main.css` contains app styles.
- `javascript/main.js` starts the app, handles delegated DOM events, and coordinates persistence and rendering.
- `javascript/render.js` fetches the selected template and renders the collection. `javascript/ui-helpers.js` contains list index lookup and Handlebars helpers.
- `javascript/storage.js` reads and writes browser storage and defines the sample data.
- `templates/` contains one collection template per renderer.
- `.eslintrc.js` is the legacy ESLint config. The repository has no package manifest, build command, or automated test suite.

## Run and verify

Serve the repository root over HTTP so the browser can load ES modules and fetch templates. With Python 3 installed, run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. The CDN scripts require network access.

For UI or state changes, check the affected flows in a browser and inspect the console. Exercise list and item creation and removal, editing, checkbox changes, JSON saves, renderer switching, and reload persistence as applicable. For template changes, check the same interaction in each affected renderer.

## Compatibility and conventions

- Review `README.md` with every change. Update it in the same change whenever behavior, setup, dependencies, or verification steps change.
- Keep `data-action`, `data-model`, and index attributes aligned between the event handlers and templates. The current list and item IDs are array indexes.
- Preserve compatibility with the `todoListCollection` localStorage key and JSON editor format. The collection is an array of `{ name, items }` objects, with items shaped as `{ text, checked }`.
- Keep user-entered values escaped in rendered HTML, including list names, item text, and the JSON editor contents.

## Modernization starting points

1. Make initialization run once and guard delegated handlers before querying list-specific DOM. Item removal currently queries the nearest list before checking the action, so unrelated clicks can throw.
2. Validate saved and manually entered JSON before replacing the collection. Persist list renames, item text edits, and checkbox changes, and verify them after reload.
3. Verify renderer support in the browser. Pug currently calls CommonJS `require()` from a native browser module. Ensure rapid renderer switches leave the latest selection visible.
4. Document setup in `README.md` and establish reproducible linting and browser smoke checks as dependencies and tooling are modernized.
