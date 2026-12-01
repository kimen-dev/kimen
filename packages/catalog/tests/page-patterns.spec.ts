// @spec:259-dashboard-and-report-blocks
// @spec:260-agent-chat-blocks
// @spec:261-record-page-blocks
// @spec:262-onboarding-block
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  getBlock,
  listBlocks,
  prepareUiSpec,
  renderUiSpec,
  type UiSpecNode,
  validateUiSpec,
} from '../src/index.js';

const patterns = [
  [
    'dashboard',
    'chart',
    ['ki-page-header', 'ki-stat', 'ki-sparkline', 'ki-chart', 'ki-data-table'],
    'S1',
  ],
  [
    'report',
    'lead',
    ['article', 'ki-stat', 'ki-chart', 'ki-ai-label', 'ki-citation', 'ki-sources'],
    'S2',
  ],
  [
    'agent-workspace',
    'conversation',
    [
      'ki-conversation',
      'ki-message',
      'ki-prompt-input',
      'ki-split-panel',
      'ki-artifact',
      'ki-dialog',
    ],
    'S1',
  ],
  [
    'chat-welcome',
    'starters',
    ['ki-app-shell', 'ki-conversation-list', 'ki-prompt-input', 'ki-suggestions'],
    'S2',
  ],
  ['create-record', 'sections', ['ki-breadcrumb', 'ki-form', 'ki-input'], 'S1'],
  [
    'list-detail',
    'list',
    ['nav', 'ki-split-panel', 'ki-filter-bar', 'ki-tabs', 'ki-description-list', 'ki-badge'],
    'S2',
  ],
  ['onboarding', 'steps', ['ol', 'ki-progress', 'aside', 'ki-button'], 'S1'],
] as const;

beforeEach(() => {
  vi.stubGlobal(
    Symbol.for('kimen.icon-registry.v1'),
    new Map(listBlocks().flatMap(({ icons }) => icons.map((icon) => [icon, '<path />']))),
  );
});
afterEach(() => vi.unstubAllGlobals());

function example(id: string) {
  const block = getBlock(id);
  if (!block) throw new Error(`Missing block ${id}`);
  return block.example;
}

function nodes(root: UiSpecNode): UiSpecNode[] {
  return [
    root,
    ...Object.values(root.slots ?? {}).flatMap((slot) =>
      slot.flatMap((child) => (typeof child === 'string' ? [] : nodes(child))),
    ),
  ];
}

it.each(patterns)('%s expands to validated components (%s, %j, %s)', (id, _slot, tags) => {
  const authored = example(id);
  const expanded = prepareUiSpec(authored);
  if (!expanded.ok) throw new Error(JSON.stringify(expanded.diagnostics));
  expect(prepareUiSpec(authored)).toEqual(expanded);
  expect(validateUiSpec(expanded.spec).ok).toBe(true);
  expect(nodes(expanded.spec.root).map((node) => node.component)).toEqual(
    expect.arrayContaining(tags),
  );
  const other = prepareUiSpec({ ...authored, root: { ...authored.root, id: 'other' } });
  if (!other.ok) throw new Error(JSON.stringify(other.diagnostics));
  const topHeadings = nodes(expanded.spec.root).filter(
    ({ component, props }) =>
      component === 'h1' || (component === 'ki-page-header' && props?.['heading-level'] === '1'),
  );
  expect(topHeadings).toHaveLength(1);
  const authoredIds = nodes(expanded.spec.root).flatMap(({ id }) => (id === undefined ? [] : [id]));
  expect(authoredIds.length).toBeGreaterThan(1);
  expect(new Set(authoredIds).size).toBe(authoredIds.length);
  expect(
    nodes(other.spec.root).some(({ id }) => id !== undefined && authoredIds.includes(id)),
  ).toBe(false);
});

it.each(patterns)('%s rejects an unknown slot and oversized slot array', (id, slot) => {
  const authored = example(id);
  const sizeSlots = {
    dashboard: 'kpis',
    report: 'kpis',
    'agent-workspace': 'conversation',
    'chat-welcome': 'starters',
    'create-record': 'sections',
    'list-detail': 'list',
    onboarding: 'steps',
  } as const;
  const root = authored.root;
  const array = sizeSlots[id];
  const oversized = (value: unknown) => Array.from({ length: 33 }, () => value);
  const replacement =
    id === 'agent-workspace'
      ? {
          ...(root['conversation'] as object),
          messages: oversized({ key: 'u', role: 'user', text: 'Hi' }),
        }
      : id === 'list-detail'
        ? { ...(root['list'] as object), data: { rows: oversized({ id: 'a', cells: ['A'] }) } }
        : oversized((root[array] as unknown[])[0]);
  for (const invalid of [
    { ...root, injected: { slot } },
    { ...root, [array]: replacement },
  ]) {
    expect(prepareUiSpec({ ...authored, root: invalid }).ok).toBe(false);
  }
});

it('S5 resolves known chart, table, metric and list names through the trusted lookup', () => {
  const datasets = new Map([
    ['runs.by_day', [{ label: 'Mon', value: 4 }]],
    ['runs.latest', [{ id: 'r1', name: 'Search' }]],
    ['runs.count', [{ value: 4 }]],
    ['tickets', [{ id: 't1', title: 'Search', status: 'Open' }]],
  ]);
  const resolveSource = vi.fn((name: string) => datasets.get(name));
  const lookup = (source: string) => ({ source });
  const dashboard = example('dashboard');
  const root = {
    ...dashboard.root,
    chart: { ...(dashboard.root['chart'] as object), data: lookup('runs.by_day') },
    table: { ...(dashboard.root['table'] as object), data: lookup('runs.latest') },
    kpis: [
      {
        key: 'runs',
        label: 'Runs',
        source: 'runs.count',
        trend: { label: 'Runs this week', description: 'Runs rose', values: [1, 4] },
      },
    ],
  };
  expect(prepareUiSpec({ ...dashboard, root }).ok).toBe(false);
  const approved = prepareUiSpec({ ...dashboard, root }, { resolveSource });
  if (!approved.ok) throw new Error(JSON.stringify(approved.diagnostics));
  const all = nodes(approved.spec.root);
  expect(all.find((item) => item.component === 'ki-stat')?.props?.['value']).toBe(4);
  expect(all.find((item) => item.component === 'ki-data-table')?.props?.['rows']).toContain(
    'Search',
  );
  const detail = example('list-detail');
  expect(
    prepareUiSpec(
      {
        ...detail,
        root: {
          ...detail.root,
          list: { ...(detail.root['list'] as object), data: lookup('tickets') },
        },
      },
      { resolveSource },
    ).ok,
  ).toBe(true);
  for (const source of ['unknown', 'https://example.test/rows', '__proto__']) {
    expect(
      prepareUiSpec(
        {
          ...dashboard,
          root: { ...root, chart: { ...(root.chart as object), data: lookup(source) } },
        },
        { resolveSource },
      ).ok,
    ).toBe(false);
  }
  expect(resolveSource).toHaveBeenCalledWith('runs.by_day');
  expect(resolveSource).not.toHaveBeenCalledWith('https://example.test/rows');
});

it('renders suspicious prose as literal text and rejects it in a source URL or named action', () => {
  const hostile = '<img src=x onerror=alert(1)>';
  const surface = document.createElement('div');
  const welcome = example('chat-welcome');
  expect(
    renderUiSpec({ ...welcome, root: { ...welcome.root, question: hostile } }, { surface }).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-page-header')?.getAttribute('heading')).toBe(hostile);
  expect(surface.querySelector('img')).toBeNull();
  const report = example('report');
  expect(
    prepareUiSpec({
      ...report,
      root: {
        ...report.root,
        sources: [{ id: 'runs', title: 'Runs', href: 'javascript:alert(1)' }],
      },
    }).ok,
  ).toBe(false);
  expect(
    prepareUiSpec({
      ...welcome,
      root: {
        ...welcome.root,
        prompt: { label: 'Message', placeholder: 'Ask a question', action: hostile },
      },
    }).ok,
  ).toBe(false);
});

it('S1 counts only completed setup tasks and preserves a single primary action', () => {
  const prepared = prepareUiSpec(example('onboarding'));
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(all.find(({ component }) => component === 'ki-progress')?.props).toMatchObject({
    value: 1,
    max: 2,
  });
  expect(all.filter(({ props }) => props?.['variant'] === 'primary')).toHaveLength(1);
});

it('S2 scopes citations to the report and rejects a reference without a source', () => {
  const authored = example('report');
  const prepared = prepareUiSpec(authored);
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  const sourceId = all.find((item) => item.component === 'ki-source')?.props?.['source-id'];
  expect(typeof sourceId).toBe('string');
  const citations = all.filter((item) => item.component === 'ki-citation');
  expect(citations).toHaveLength(4);
  expect(citations.every((item) => item.props?.['ref'] === sourceId)).toBe(true);
  expect(
    prepareUiSpec({
      ...authored,
      root: { ...authored.root, lead: { text: 'Unsupported finding', refs: ['unknown'] } },
    }).ok,
  ).toBe(false);
});

it('S2 projects the selected row to the detail while keeping stable record addresses', () => {
  const authored = example('list-detail');
  const rows = [
    { id: 't1', cells: ['T1', 'Search index is stale', 'Open'] },
    { id: 'T-2', cells: ['T2', 'Export failed', 'Closed'] },
  ];
  const render = (current: string, rows: { id: string; cells: string[] }[]) =>
    prepareUiSpec({
      ...authored,
      root: {
        ...authored.root,
        current,
        list: { ...(authored.root['list'] as object), data: { rows } },
      },
    });
  const first = render('t1', rows);
  const second = render('T-2', [...rows].reverse());
  if (!first.ok || !second.ok) throw new Error(JSON.stringify([first, second]));
  const recordId = (root: UiSpecNode) =>
    nodes(root).find((item) => item.component === 'ki-button' && item.props?.['value'] === 'T-2')
      ?.id;
  expect(recordId(first.spec.root)).toBe(recordId(second.spec.root));
  expect(nodes(second.spec.root)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        component: 'ki-description',
        props: { name: 'Status' },
        slots: { '': ['Closed'] },
      }),
      expect.objectContaining({ component: 'h2', slots: { '': ['Export failed'] } }),
    ]),
  );
});

it('S1 binds only authored fields to Create Record submission', () => {
  const authored = example('create-record');
  const prepared = prepareUiSpec(authored);
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(all.find(({ action }) => action === 'create')?.collect).toEqual({
    'field-name': all.find(({ component }) => component === 'ki-input')?.id,
  });
  expect(all.find(({ action }) => action === 'cancel')?.collect).toBeUndefined();
});

it('rejects unknown named sources in an artifact, report and record list', () => {
  const artifact = example('agent-workspace');
  const workspaceArtifact = artifact.root['artifact'] as { chart: object };
  const report = example('report');
  const list = example('list-detail');
  const data = { source: 'not-declared' };
  const specs = [
    {
      ...artifact,
      root: {
        ...artifact.root,
        artifact: { ...workspaceArtifact, chart: { ...workspaceArtifact.chart, data } },
      },
    },
    { ...report, root: { ...report.root, chart: { ...(report.root['chart'] as object), data } } },
    { ...list, root: { ...list.root, list: { ...(list.root['list'] as object), data } } },
  ];
  for (const spec of specs) {
    const resolveSource = vi.fn(() => undefined);
    const result = prepareUiSpec(spec, { resolveSource });
    expect(result.ok).toBe(false);
    expect(resolveSource).toHaveBeenCalledWith(data.source);
  }
});

it('expands choice fields with one value or a bounded set of invitees', () => {
  const authored = example('create-record');
  const section = {
    key: 'members',
    title: 'Members',
    why: 'Invite teammates.',
    fields: [
      {
        type: 'radio',
        key: 'access',
        label: 'Access',
        value: 'viewer',
        options: [
          { key: 'viewer', label: 'Viewer' },
          { key: 'editor', label: 'Editor' },
        ],
      },
      {
        type: 'combobox',
        key: 'invitees',
        label: 'Invitees',
        value: ['ana'],
        options: [
          { key: 'ana', label: 'Ana' },
          { key: 'leo', label: 'Leo' },
        ],
      },
    ],
  };
  const prepared = prepareUiSpec({ ...authored, root: { ...authored.root, sections: [section] } });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(all.find(({ component }) => component === 'ki-radio-group')?.props?.['value']).toBe(
    'viewer',
  );
  expect(all.find(({ component }) => component === 'ki-combobox')?.props).toMatchObject({
    multiple: true,
    value: '["ana"]',
  });
});

it('S4 prepares all discovery examples under the standalone MCP URL policy', () => {
  for (const [id] of patterns) {
    const prepared = prepareUiSpec(example(id), { allowedUrlOrigins: [], requireBlockIds: true });
    expect(prepared.ok, JSON.stringify(prepared.diagnostics)).toBe(true);
  }
});
