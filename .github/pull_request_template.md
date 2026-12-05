## What changed

<!-- A short summary of the change and why it is needed. Link related issues, e.g. "Closes #123". -->

## How it was verified

<!-- Browsers, renderers/engines, and flows you checked. -->

## Checklist

- [ ] Branch is based on the latest `main`, and this pull request does not depend on an unmerged one.
- [ ] `npm run lint`, `npm test`, and `npm run smoke` pass locally.
- [ ] `git diff --check` is clean.
- [ ] README updated if behavior, setup, dependencies, or verification steps changed.
- [ ] Shared `?v=` number bumped in `index.html`, `benchmark.html`, and the module imports if CSS, modules, or templates changed.
- [ ] Local asset URLs are still relative, so the app works under `/csr-todo-list/`.
- [ ] The `todoListCollection` key and JSON format are unchanged, and user text is still escaped.
- [ ] Only synthetic data is used.
