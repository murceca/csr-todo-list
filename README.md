<p align="center">
  <img src="logo.svg" alt="csr-todo-list logo" width="64" height="64">
</p>

<h1 align="center">csr-todo-list</h1>

<p align="center">
  A zero-build, client-side to-do list manager and template-engine lab — compare 12 rendering engines, edit live JSON, and benchmark real browser DOM performance.
</p>

<p align="center">
  <a href="https://murceca.github.io/csr-todo-list/">Live App</a> ·
  <a href="https://murceca.github.io/csr-todo-list/benchmark.html">Template Benchmark</a>
</p>

<p align="center">
  <a href="https://github.com/murceca/csr-todo-list/actions/workflows/ci.yml"><img src="https://github.com/murceca/csr-todo-list/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs welcome"></a>
</p>

---

## Highlights

- **Dedicated template preview (12 engines):** Switch between **EJS** (default), **Mustache**, **Eta**, **lit-html**, **LiquidJS**, **Nunjucks**, **Handlebars**, **React**, **Vue**, **Preact**, **SolidJS**, and **Alpine.js**, and toggle between **Preview** and **Source** without disrupting keyboard focus, task drafts, or unapplied JSON edits.
- **Fast, keyboard-friendly task workspace:** Create lists, add tasks inline (`Enter` to submit, `Escape` to clear, automatic focus return), edit list names and task text inline, and track per-list completion counts across **All**, **Active**, and **Completed** filters.
- **Undo deletion:** Restore the most recent deleted task or list to its exact original position and completion state while preserving any edits made afterward.
- **Live JSON editor & file import/export:** Edit the collection directly with draft protection (`Reset draft` / `Apply JSON`), export the live collection as `.json`, or import `.json` files with validation, a review summary, and live-edit warnings.
- **Zero-build & GitHub Pages ready:** Static HTML, CSS, ES modules, and CDN-hosted engines with versioned asset URLs (`?v=`) and `/csr-todo-list/` base-path compatibility.

---

## Benchmark: 20, 200, and 2,000 Tasks

Open **Benchmark** from the page header (or `benchmark.html`) to compare engines on identical deterministic fixtures of **20**, **200**, and **2,000** tasks (stress case).

![Template benchmark results across 20, 200, and 2,000 tasks](docs/benchmark-results.png)

### Key takeaways from the 2,000-task stress run

- **Small & medium collections (20–200 tasks):** All 12 engines stay responsive at 20 tasks (`~14–18 ms` p50 interaction latency); at 200 tasks, 11 engines stay at `~14–20 ms` p50 while **Alpine.js** (synchronous directive-tree re-init) reaches `~36–45 ms` p50.
- **Large collections (2,000 tasks, 8,492 DOM nodes):** String-based `innerHTML` engines replace 83 DOM nodes per toggle (`97–187 ms` p50), and **Alpine.js** re-initializes the full directive tree (`+4086 / -2044` DOM mutations, `352–380 ms` p50), whereas DOM-diffing and fine-grained engines (**lit-html**, **Preact**, **SolidJS**, **Vue**, **React**) patch in place (`+0 / -0` DOM mutations) — with **lit-html** (`8–28 ms` p50), **Preact** (`11–19 ms` p50), **SolidJS** (`9–22 ms` p50), **Vue** (`11–21 ms` p50), and **React** (`20–29 ms` p50).

### Metrics & reproducibility

- **Metrics recorded:** Cold/warm template fetch, compile time, HTML generation (`p50`/`p95`), DOM insertion (`p50`), end-to-end Add/Toggle/Edit interaction-to-next-paint latency (`p50` and `p95`), total DOM element count, toggle DOM additions/removals (`MutationObserver`), and script transfer sizes (`PerformanceResourceTiming`).
- **Reproduce:** Use a clean browser profile, choose fixture sizes and sample count (15 samples in the capture above), click **Run benchmark**, and use **Export JSON** to save the report with browser `userAgent`, sample count, and timestamp.

---

## Run locally

With Python 3 installed, run this command from the repository root:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`. The browser needs network access to load the template engines from CDNs.

---

## Using the app

### Rendering templates

The **Rendering Template** panel provides a dedicated preview of the committed collection alongside the template source. Use **Preview** or **Source** to toggle views, and use the engine selector to switch between **EJS**, **Mustache**, **Eta**, **lit-html**, **LiquidJS**, **Nunjucks**, **Handlebars**, **React**, **Vue**, **Preact**, **SolidJS**, and **Alpine.js**. The main interactive task workspace renders with **lit-html** (falling back to **EJS**) for in-place DOM updates, while switching preview engines leaves the workspace, keyboard focus, and any unapplied JSON draft intact. If a switch fails, the app keeps the previous preview and restores the selector. The Pug template is kept in the repository for reference; see [docs/pug-evaluation.md](docs/pug-evaluation.md) for the browser-adapter evaluation.

### Editing tasks

List names, item text, and checkbox changes save as you edit to `localStorage` (`todoListCollection`). If browser storage is unavailable, the app shows a warning and keeps the latest changes in memory for the current tab.

Use **New list** in the task toolbar. To add a task, type into the field at the bottom of a list and press `Enter` or select **Add task** (`Escape` clears the unfinished entry). Focus returns to the field so you can enter another task. Each list shows its completion count across all tasks, even when filtered by **All**, **Active**, or **Completed**.

Deleting a task or list shows an **Undo** banner for the most recent deletion, restoring it to its original position (including completion state) while keeping later edits. Applying JSON or an import clears any pending undo.

### Editing & importing JSON

The **JSON** and **Rendering Template** panels sit above the task lists. Drag the bottom-right corner of the JSON editor to resize it; on desktop, the template panel (preview and source) follows the editor's height.

Edit the JSON and select **Apply JSON** (an array of `{ name, items: [{ text, checked }] }` objects, or `[]` to clear). Invalid JSON stays in the editor for correction, and **Reset draft** refreshes the editor from the latest collection.

Use **Export JSON** in the page header to download the live collection as a `.json` file. Use **Import JSON** to validate a `.json` file and review its filename and counts before selecting **Apply import** or **Cancel**. Unreadable or malformed files leave current data and any open JSON draft unchanged.

---

## Contributing

Contributions are welcome: bug reports, accessibility fixes, docs, and especially **new template engines or UI libraries** for the preview and benchmark. Read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, the checks to run before a pull request, the project rules (GitHub Pages base path, `?v=` cache busting, saved-data format), and a step-by-step **Adding an engine** guide. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md) and report security issues as described in [SECURITY.md](SECURITY.md).

Open an [issue](https://github.com/murceca/csr-todo-list/issues/new/choose) to report a bug, request a feature, or suggest an engine. Work on a branch and open a pull request instead of pushing to `main`.

---

## Verification & tests

Run the JSON validation tests, ESLint, and Playwright browser smoke checks with Node.js 22.12 or newer:

```sh
npm test
npm run lint
npm run smoke
```

### Browser smoke checks

Use a test browser profile with the developer console open:

1. Open the page with fresh storage and confirm the sample lists render. Repeat with an existing collection and confirm it loads.
2. Create and delete a list and a task. Confirm `Enter` adds a task once, `Escape` clears the unfinished entry, and blank entries are ignored.
3. Rename a list, edit an item, and toggle its checkbox. Reload after each edit to check persistence.
4. Apply valid JSON, then try malformed JSON. Check that malformed input leaves the last valid collection intact.
5. Select each preview engine (EJS, Mustache, Eta, lit-html, LiquidJS, Nunjucks, Handlebars, React, Vue, Preact, SolidJS, Alpine.js) and toggle between **Preview** and **Source**. Confirm escaping, empty lists, checked tasks, focus preservation, and draft preservation. Block a template request in DevTools and verify the previous preview stays visible and the selector is restored.
6. Check desktop and mobile widths, resize the JSON editor on desktop, and confirm drafts stay intact across live edits and engine switches.
7. Switch between task filters and check that completion counts still include hidden tasks. Edit, complete, and delete tasks with a filter active, then return to **All**.
8. Delete a task (including the last task in a list) and a list, then select **Undo** and verify position, completion state, counts, focus, and reload persistence. Verify **Undo** under an active filter and clearing on **Apply JSON**.
9. Export and re-import collections (including empty collections and filenames/text with spaces and non-ASCII characters), test malformed/incompatible files, edit tasks during import review, and verify **Apply import** and **Cancel**.
10. Open `benchmark.html` over HTTP, run **All 12 engines** at 20, 200, and 2,000 tasks, and confirm all metrics and **Export JSON** work without errors.
