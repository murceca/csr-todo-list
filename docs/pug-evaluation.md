# Pug Adapter Evaluation

`templates/todo-list-collection.pug` is retained in the repository for reference, while the active selector offers EJS, Mustache, Eta, `lit-html`, LiquidJS, Nunjucks, and Handlebars.

## Findings

1. **Full compiler (`pug`):** Depends on Node.js core modules (`fs`, `path`). Loading it dynamically in the browser requires polyfills and pulls a large bundle (~30 KB+ minified ESM wrapper with runtime Node-env caveats), which does not fit a lightweight zero-build browser demo.
2. **Third-party browser wrappers (`browser-pug`):** Legacy AMD/global bundles (~150–250 KB raw) are unmaintained and restrict Pug features.
3. **Pre-compilation (`pug --client` + `pug-runtime`):** Ships a lean runtime (~6–8 KB gzipped), but requires a build step to pre-compile `.pug` files into JS modules before deployment.
4. **Template parity:** The retained `todo-list-collection.pug` also predates Stage 4 features (inline `<form data-task-entry>`, `.task-progress` counts, and `.task-empty` states).

## Recommendation

Keep Pug **out of the selector** while the project remains no-build. Revisit `pug --client` + `pug-runtime` only if static build tooling is adopted in the future.

