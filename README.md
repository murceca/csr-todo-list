# csr-todo-list

A browser-based to-do list manager that demonstrates client-side rendering with multiple template engines. Create and remove lists and items, edit the collection as JSON, and inspect the source of the selected template. The app stores the collection in your browser using `localStorage`.

The app is hosted on [GitHub Pages](https://murceca.github.io/csr-todo-list/). Changes to asset paths or build tooling must remain compatible with the `/csr-todo-list/` base path.

The app versions its local stylesheet, JavaScript modules, and template requests so browsers can load a consistent set of files after a release.

## Run locally

With Python 3 installed, run this command from the repository root:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`. The browser needs network access to load the template engines from CDNs.

## Rendering templates

The **Rendering Template** panel provides a dedicated preview of the committed collection alongside the template source. Use **Preview** or **Source** to toggle views, and use the engine selector to switch between EJS (the default), Mustache, Nunjucks, and Handlebars. Switching preview engines leaves the interactive task workspace, keyboard focus, and any unapplied JSON draft intact. If a switch fails, the app keeps the previous preview and restores the selector. The Pug template is kept in the repository for future work and needs a browser-compatible adapter before it can be selected.

## Editing tasks

List names, item text, and checkbox changes save as you edit. If browser storage is unavailable, the app shows a warning and keeps the latest changes in memory for the current tab.

Use **New list** in the task toolbar. To add a task, type into the field at the bottom of a list and press Enter or select **Add task**. Escape clears the unfinished entry. After adding a task, focus returns to the field so you can enter another one. Completed tasks stay visible with a checked box and crossed-out text.

Each list shows its completion count. Use **All**, **Active**, or **Completed** to filter the visible tasks across lists. The count always covers the entire list.

Deleting a task or list shows an **Undo** banner for the most recent deletion. Selecting **Undo** restores it to its original position (including completion state) while keeping any edits or additions made after the deletion. Applying JSON clears any pending undo.

## Editing the collection as JSON

The **JSON** and **Rendering Template** panels sit above the task lists. Drag the handle at the bottom-right corner of the JSON editor to resize it. When the panels are side by side, the template panel (preview and source) follows the editor's height. When the panels stack on narrow screens, only the JSON editor resizes.

Edit the JSON and select **Apply JSON**. The collection must be an array of lists, each with a text `name` and an `items` array. Each item needs text in `text` and a Boolean `checked` value. An empty array clears the collection.

Invalid JSON stays in the editor for correction. Renderer switches preserve drafts. If the live collection changes while a draft is open, copy the draft and use **Reset draft** to refresh the editor before merging your changes.

Use **Export JSON** in the page header to download the live collection as a `.json` file. Use **Import JSON** to validate a `.json` file and review its filename and counts before selecting **Apply import** or **Cancel**. Unreadable or malformed files leave the current collection and any open JSON draft unchanged. If you edit tasks while an import is open for review, the review banner warns you before applying.

## Browser smoke checks

Use a test browser profile and open the developer console. Record the browser and renderer when a check fails.

1. Open the page with fresh storage and confirm the sample lists render. Repeat with an existing collection and confirm it loads.
2. Create and delete a list and a task. Confirm Enter adds a task once, Escape clears the unfinished entry, and blank entries are ignored. Click outside a list and check the console for errors.
3. Rename a list, edit an item, and toggle its checkbox. Reload after each edit to check persistence.
4. Apply valid JSON, then try malformed JSON. Check that malformed input leaves the last valid collection intact.
5. Select each available preview engine (EJS, Mustache, Nunjucks, Handlebars) and toggle between **Preview** and **Source**. Confirm that the preview renders the committed collection (including escaping, empty lists, and checked tasks) while preserving keyboard focus and any open JSON draft. Switch twice in quick succession and check that the last selection remains active. Block a template request in developer tools and verify that the previous preview stays visible and the selector is restored.
6. Open the page at desktop and mobile widths and check that both panels come before the tasks. Resize the JSON editor and check that the template source follows its height on desktop. Type a JSON draft, then add a list and switch engines. Check that the draft stays in the editor and can be reset.
7. Switch between task filters and check that completion counts still include hidden tasks. Edit, complete, and delete tasks with a filter active, then return to **All** and confirm the expected tasks remain.
8. Delete a task (including the last task in a list) and a list, then select **Undo** and verify each returns to its original position with its completion state, completion count, focus, and persistence after reload. Edit or add tasks before selecting **Undo** and confirm those changes are kept. Delete a task under an active filter, select **Undo**, and verify the count and visibility. Finally, delete an item, apply valid JSON, and confirm the **Undo** banner clears.
9. Export the live collection with **Export JSON** (including an empty collection and a collection containing spaces and non-ASCII characters), then import it back with **Import JSON** and confirm the review summary and round-trip result. Test malformed JSON and incompatible structures to confirm current data and any pending JSON draft stay intact. Test importing a valid file with a filename containing spaces and non-ASCII characters while a JSON draft is open, edit a task during review to verify the live-change warning, and confirm **Apply import** and **Cancel** behave as expected.
10. Open `benchmark.html` over HTTP, run **EJS vs Mustache** at 20, 200, and 2,000 tasks, and confirm the table reports fetch, compile, generation, DOM insertion, add/toggle/edit p50/p95 latencies, DOM node counts, and toggle mutations.

## Benchmarking

Open **Benchmark** from the page header (or `http://127.0.0.1:8000/benchmark.html`) to run repeatable browser benchmarks on identical deterministic fixtures of **20**, **200**, and **2,000** tasks (stress case).

- **Metrics recorded**: cold/warm template fetch, compile time, HTML generation (p50/p95), DOM insertion (p50), end-to-end add/toggle/edit interaction-to-next-paint latency (p50 and p95), DOM element count, DOM node additions/removals on toggle, and script transfer sizes (`PerformanceResourceTiming`).
- **Reproducibility**: Use a clean browser profile, record the browser version, device/throttling profile, cache state (warm vs disabled cache in DevTools), sample count, and commit hash, and export the JSON report via **Export JSON**.

Run the JSON validation tests with `node --test tests/collection-json.test.mjs` using Node.js 22.12 or newer.
