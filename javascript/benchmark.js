import { fetchTemplate, compileRenderer, renderingOptions } from './render.js?v=20';

const createFixture = (taskCount) => {
  const lists = [
    { name: 'Empty backlog & <check>', items: [] }
  ];
  const listSize = taskCount >= 200 ? 50 : 5;
  let remaining = taskCount;
  let listIndex = 1;

  while (remaining > 0) {
    const count = Math.min(listSize, remaining);
    const items = [];
    for (let i = 0; i < count; i++) {
      const globalIndex = taskCount - remaining + i + 1;
      items.push({
        text: `Task #${globalIndex} — café & <tag-${globalIndex % 7}>`,
        checked: globalIndex % 3 === 0
      });
    }
    lists.push({ name: `List ${listIndex++} & "notes"`, items });
    remaining -= count;
  }
  return lists;
};

const percentile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
};

const round = (n) => Number(n.toFixed(2));

const nextPaint = () => new Promise((resolve) => {
  requestAnimationFrame(() => setTimeout(resolve, 0));
});

const measureToggleMutations = (stage, renderer, collection) => {
  const targetList = collection.find((l) => l.items.length > 0);
  const targetItem = targetList.items[0];
  let added = 0;
  let removed = 0;

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      added += record.addedNodes.length;
      removed += record.removedNodes.length;
    }
  });
  observer.observe(stage, { childList: true, subtree: true });
  targetItem.checked = !targetItem.checked;
  renderer.mount(stage, renderer.generate(collection));
  observer.takeRecords().forEach((record) => {
    added += record.addedNodes.length;
    removed += record.removedNodes.length;
  });
  observer.disconnect();
  return { added, removed };
};

const runEngineBenchmark = async (engine, taskCount, samples, stageRoot, statusEl) => {
  statusEl.textContent = `Running ${engine.toUpperCase()} (${taskCount} tasks, ${samples} samples)…`;
  const stage = document.createElement('div');
  stage.className = 'task-grid';
  stageRoot.replaceChildren(stage);
  await nextPaint();

  const coldStart = performance.now();
  const template = await fetchTemplate(engine, `?bench=${Date.now()}-${Math.random()}`);
  const fetchColdMs = performance.now() - coldStart;

  const warmStart = performance.now();
  await fetchTemplate(engine);
  const fetchWarmMs = performance.now() - warmStart;

  const compileStart = performance.now();
  const renderer = await compileRenderer(engine, template);
  const compileMs = performance.now() - compileStart;

  const fixture = createFixture(taskCount);
  const genTimes = [];
  const domTimes = [];
  const addTimes = [];
  const toggleTimes = [];
  const editTimes = [];

  for (let i = 0; i < samples; i++) {
    const t0 = performance.now();
    const generated = renderer.generate(fixture);
    const t1 = performance.now();
    renderer.mount(stage, generated);
    const t2 = performance.now();
    genTimes.push(t1 - t0);
    domTimes.push(t2 - t1);
  }

  const domElements = stage.querySelectorAll('*').length;
  const toggleMutations = measureToggleMutations(stage, renderer, fixture);

  for (let i = 0; i < samples; i++) {
    const list = fixture[1] ?? fixture[0];

    const addStart = performance.now();
    list.items.push({ text: `Bench add ${i}`, checked: false });
    renderer.mount(stage, renderer.generate(fixture));
    await nextPaint();
    addTimes.push(performance.now() - addStart);
    list.items.pop();

    const toggleStart = performance.now();
    list.items[0].checked = !list.items[0].checked;
    renderer.mount(stage, renderer.generate(fixture));
    await nextPaint();
    toggleTimes.push(performance.now() - toggleStart);

    const editStart = performance.now();
    list.items[0].text = `Edited ${i} & <safe>`;
    renderer.mount(stage, renderer.generate(fixture));
    await nextPaint();
    editTimes.push(performance.now() - editStart);
  }

  return {
    engine,
    taskCount,
    samples,
    fetchColdMs: round(fetchColdMs),
    fetchWarmMs: round(fetchWarmMs),
    compileMs: round(compileMs),
    generateP50Ms: round(percentile(genTimes, 50)),
    generateP95Ms: round(percentile(genTimes, 95)),
    domInsertP50Ms: round(percentile(domTimes, 50)),
    addP50Ms: round(percentile(addTimes, 50)),
    addP95Ms: round(percentile(addTimes, 95)),
    toggleP50Ms: round(percentile(toggleTimes, 50)),
    toggleP95Ms: round(percentile(toggleTimes, 95)),
    editP50Ms: round(percentile(editTimes, 50)),
    editP95Ms: round(percentile(editTimes, 95)),
    domElements,
    toggleAddedNodes: toggleMutations.added,
    toggleRemovedNodes: toggleMutations.removed
  };
};

const getScriptTransferReport = () => performance.getEntriesByType('resource')
  .filter((entry) => entry.initiatorType === 'script')
  .map((entry) => ({
    name: entry.name.split('/').pop(),
    transferSize: entry.transferSize,
    encodedBodySize: entry.encodedBodySize,
    decodedBodySize: entry.decodedBodySize
  }));

const renderReport = (report) => {
  const container = document.querySelector('#benchmark-results');
  const table = document.createElement('table');
  table.className = 'benchmark-table';

  const headers = [
    'Engine', 'Tasks', 'Fetch cold/warm (ms)', 'Compile (ms)',
    'Generate p50/p95 (ms)', 'DOM insert p50 (ms)',
    'Add p50/p95 (ms)', 'Toggle p50/p95 (ms)', 'Edit p50/p95 (ms)',
    'DOM nodes', 'Toggle + / -'
  ];

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const label of headers) {
    const th = document.createElement('th');
    th.textContent = label;
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement('tbody');
  for (const row of report.results) {
    const tr = document.createElement('tr');
    const cells = [
      row.engine,
      String(row.taskCount),
      `${row.fetchColdMs} / ${row.fetchWarmMs}`,
      String(row.compileMs),
      `${row.generateP50Ms} / ${row.generateP95Ms}`,
      String(row.domInsertP50Ms),
      `${row.addP50Ms} / ${row.addP95Ms}`,
      `${row.toggleP50Ms} / ${row.toggleP95Ms}`,
      `${row.editP50Ms} / ${row.editP95Ms}`,
      String(row.domElements),
      `+${row.toggleAddedNodes} / -${row.toggleRemovedNodes}`
    ];
    for (const value of cells) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(tbody);
  container.replaceChildren(table);
  container.hidden = false;
};

let lastReport = null;

const listFormatter = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

const getSelectedEngines = () => [...document.querySelectorAll('#engine-selector input:checked')]
  .map((input) => ({ engine: input.value, label: input.dataset.label }));

const syncEngineSelection = () => {
  const selected = getSelectedEngines();
  const total = renderingOptions.length;
  const subtitle = document.querySelector('#benchmark-subtitle');
  const trigger = document.querySelector('#engine-dropdown-label');
  const runBtn = document.querySelector('#run-benchmark');

  runBtn.disabled = selected.length === 0;
  if (selected.length === 0) {
    trigger.textContent = 'None (0)';
    subtitle.textContent = 'Select at least one engine to benchmark on identical 20, 200, and 2,000-task fixtures.';
  } else if (selected.length === total) {
    trigger.textContent = `All (${total})`;
    subtitle.textContent = `Compare all ${total} engines on identical 20, 200, and 2,000-task fixtures.`;
  } else if (selected.length === 1) {
    trigger.textContent = selected[0].label;
    subtitle.textContent = `Benchmark ${selected[0].label} on identical 20, 200, and 2,000-task fixtures.`;
  } else if (selected.length <= 3) {
    trigger.textContent = `${selected.length} selected`;
    subtitle.textContent = `Compare ${listFormatter.format(selected.map((s) => s.label))} on identical 20, 200, and 2,000-task fixtures.`;
  } else {
    trigger.textContent = `${selected.length} selected`;
    subtitle.textContent = `Compare ${selected.length} engines (${selected.slice(0, 3).map((s) => s.label).join(', ')}, …) on identical 20, 200, and 2,000-task fixtures.`;
  }
};

const initEngineSelector = () => {
  const dropdown = document.querySelector('#engine-dropdown');
  const selector = document.querySelector('#engine-selector');
  for (const [engine, label] of renderingOptions) {
    const optionLabel = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = engine;
    checkbox.dataset.label = label;
    checkbox.checked = true;
    const text = document.createElement('span');
    text.textContent = label;
    optionLabel.append(checkbox, text);
    selector.append(optionLabel);
  }
  selector.addEventListener('change', syncEngineSelection);
  document.querySelector('#select-all-engines').addEventListener('click', () => {
    selector.querySelectorAll('input').forEach((input) => { input.checked = true; });
    syncEngineSelection();
  });
  document.querySelector('#clear-engines').addEventListener('click', () => {
    selector.querySelectorAll('input').forEach((input) => { input.checked = false; });
    syncEngineSelection();
  });
  document.addEventListener('click', (event) => {
    if (dropdown.open && !dropdown.contains(event.target)) dropdown.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dropdown.open) dropdown.open = false;
  });
  syncEngineSelection();
};

initEngineSelector();

document.querySelector('#run-benchmark').addEventListener('click', async () => {
  const runBtn = document.querySelector('#run-benchmark');
  const exportBtn = document.querySelector('#export-benchmark');
  const statusEl = document.querySelector('#benchmark-status');
  const stage = document.querySelector('#benchmark-stage');

  const sizeValue = document.querySelector('#fixture-size').value;
  const sizes = sizeValue === 'all' ? [20, 200, 2000] : [Number(sizeValue)];
  const engines = getSelectedEngines().map((s) => s.engine);
  if (engines.length === 0) return;
  const samples = Math.max(3, Math.min(100, Number(document.querySelector('#sample-count').value) || 15));

  runBtn.disabled = true;
  exportBtn.disabled = true;
  const results = [];

  try {
    for (const taskCount of sizes) {
      for (const engine of engines) {
        results.push(await runEngineBenchmark(engine, taskCount, samples, stage, statusEl));
      }
    }
    lastReport = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      samples,
      scripts: getScriptTransferReport(),
      results
    };
    renderReport(lastReport);
    statusEl.textContent = `Completed ${results.length} benchmark runs.`;
    exportBtn.disabled = false;
  } catch (error) {
    statusEl.textContent = `Benchmark failed: ${error.message}`;
    console.error(error);
  } finally {
    runBtn.disabled = false;
  }
});

document.querySelector('#export-benchmark').addEventListener('click', () => {
  if (!lastReport) return;
  const blob = new Blob([JSON.stringify(lastReport, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'csr-todo-benchmark.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
});
