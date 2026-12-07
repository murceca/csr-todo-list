import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.ejs': 'text/plain; charset=utf-8',
  '.mustache': 'text/plain; charset=utf-8',
  '.eta': 'text/plain; charset=utf-8',
  '.liquid': 'text/plain; charset=utf-8',
  '.nunjucks': 'text/plain; charset=utf-8',
  '.hbs': 'text/plain; charset=utf-8'
};

const startServer = () => new Promise((resolve) => {
  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url, 'http://127.0.0.1');
    let relPath = decodeURIComponent(reqUrl.pathname);
    if (relPath.startsWith('/csr-todo-list/')) {
      relPath = relPath.slice('/csr-todo-list'.length);
    }
    if (relPath === '/' || relPath === '') relPath = '/index.html';

    const filePath = path.resolve(ROOT, `.${relPath}`);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    try {
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    resolve({ server, baseUrl: `http://127.0.0.1:${port}/csr-todo-list/` });
  });
});

test('browser smoke checks under /csr-todo-list/', async () => {
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  try {
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForSelector('#todo-list-collection-container .todo-list');

    const initialLists = await page.locator('#todo-list-collection-container .todo-list').count();
    assert.equal(initialLists, 4);

    // Inline task entry + Escape clear
    const firstInput = page.locator('#todo-list-collection-container [data-task-entry] [name="taskText"]').first();
    await firstInput.fill('Unfinished');
    await firstInput.press('Escape');
    assert.equal(await firstInput.inputValue(), '');

    await firstInput.fill('Smoke test task <safe>');
    await firstInput.press('Enter');
    await page.waitForFunction(() => document.querySelector('#todo-list-collection-container .todo-list')?.innerText.includes('Smoke test task <safe>'));

    // Delete task + Undo restoration
    const firstCard = page.locator('#todo-list-collection-container .todo-list').first();
    await firstCard.locator('[data-action="remove-todo-list-item"]').last().click();
    await page.waitForSelector('[data-undo-banner]:not([hidden])');
    await page.click('[data-action="undo-delete"]');
    assert.equal(await page.locator('[data-undo-banner]').isHidden(), true);

    // Switch preview engines while keeping JSON draft
    await page.fill('#collection-json', '[');
    for (const engine of ['mustache', 'eta', 'lit-html', 'liquidjs', 'nunjucks', 'handlebars', 'react', 'vue', 'preact', 'solid', 'alpine', 'ejs']) {
      await page.selectOption('#rendering-engine', engine);
      await page.waitForFunction((expectedEngine) => {
        const preview = document.querySelector('#template-preview');
        return preview?.querySelectorAll('.todo-list').length >= 4
          && document.querySelector('#rendering-engine')?.value === expectedEngine;
      }, engine);
    }
    assert.equal(await page.inputValue('#collection-json'), '[');
    await page.click('[data-model="reset-json"]');

    // Reload persistence
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('#todo-list-collection-container .todo-list');
    const persisted = await firstCard.innerText();
    assert.match(persisted, /Smoke test task <safe>/);

    // Benchmark page smoke check
    await page.goto(`${baseUrl}benchmark.html`, { waitUntil: 'networkidle' });
    await page.selectOption('#fixture-size', '20');
    await page.fill('#sample-count', '3');
    await page.click('#run-benchmark');
    await page.waitForSelector('.benchmark-table tbody tr');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});

