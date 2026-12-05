# Security Policy

## Scope

csr-todo-list is a static, client-side demo. It stores data only in your browser's `localStorage` and loads template engines from public CDNs. It has no server or user accounts.

Examples of issues worth reporting:

- A way to inject script through list names, task text, imported JSON files, or the JSON editor (cross-site scripting).
- A CDN script or dependency that is loaded without integrity checks or from an unexpected origin.
- A vulnerability in a dependency used by the app or its CI workflow.

## Supported versions

Only the latest version on `main` (the one deployed at <https://murceca.github.io/csr-todo-list/>) is supported.

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Include the steps to reproduce, the browser and engine you used, and the impact you expect. Use synthetic data only.

You can expect an acknowledgement within about a week. Once a fix is released, you will be credited if you wish.
