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

function nodeMatching(all: UiSpecNode[], matches: (node: UiSpecNode) => boolean): UiSpecNode {
  const match = all.find(matches);
  if (match === undefined) throw new Error('Expected node was not expanded');
  return match;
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

it.each(patterns)('%s rejects an unknown slot', (id, slot) => {
  const authored = example(id);
  expect(prepareUiSpec({ ...authored, root: { ...authored.root, injected: { slot } } }).ok).toBe(
    false,
  );
});

it.each([
  ['dashboard', 'kpis', 4, ''],
  ['report', 'kpis', 3, ''],
  ['agent-workspace', 'conversation', 16, 'messages'],
  ['chat-welcome', 'starters', 4, ''],
  ['create-record', 'sections', 5, ''],
  ['list-detail', 'list', 16, 'data'],
  ['onboarding', 'steps', 8, ''],
] as const)('%s caps %s at %i valid entries', (id, slot, cap, nested) => {
  const authored = example(id);
  const input = (length: number) => {
    const values = Array.from({ length }, (_, index) => {
      const key = `item-${String(index)}`;
      if (id === 'agent-workspace') return { key, role: 'user', text: key };
      if (id === 'list-detail')
        return { id: index === 0 ? 't1' : key, cells: [key, `Ticket ${key}`, 'Open'] };
      const entry = structuredClone((authored.root[slot] as Record<string, unknown>[])[0]);
      if (id === 'onboarding') return { ...entry, key, title: key };
      if (id === 'create-record') {
        return { ...entry, key, title: key, fields: [{ key, type: 'text', label: key }] };
      }
      return id === 'chat-welcome' ? { ...entry, title: key } : { ...entry, key };
    });
    const base = authored.root[slot] as object;
    const value =
      id === 'agent-workspace'
        ? { ...base, messages: values }
        : id === 'list-detail'
          ? { ...base, data: { rows: values } }
          : values;
    return { ...authored, root: { ...authored.root, [slot]: value } };
  };
  const max = prepareUiSpec(input(cap));
  expect(max.ok, JSON.stringify(max.diagnostics)).toBe(true);
  const beyond = prepareUiSpec(input(cap + 1));
  expect(beyond.diagnostics).toEqual([
    expect.objectContaining({ path: ['root', slot, nested].filter(Boolean).join('.') }),
  ]);
});

it('S1 expands Dashboard metrics, main chart, ranking and recent records with distinct data', () => {
  const prepared = prepareUiSpec(example('dashboard'));
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(all.find(({ component }) => component === 'ki-stat')?.props).toMatchObject({
    label: 'Runs',
    value: 21,
  });
  expect(
    all.filter(({ component }) => component === 'ki-chart').map(({ props }) => props),
  ).toMatchObject([
    { type: 'bar', heading: 'Runs by day', data: '{"rows":[{"label":"Mon","value":12}]}' },
    { type: 'bar-list', heading: 'Top tools', data: '{"rows":[{"label":"Search","value":8}]}' },
  ]);
  const table = all.find(({ component }) => component === 'ki-data-table');
  expect(table?.props?.['caption']).toBe('Recent runs');
  expect(table?.props?.['rows']).toContain('Search');
});

it('preserves the visible Dashboard identifier independently of the table row identity', () => {
  const authored = example('dashboard');
  const prepared = prepareUiSpec({
    ...authored,
    root: {
      ...authored.root,
      table: {
        title: 'Recent runs',
        columns: [
          { key: 'id', label: 'Run ID' },
          { key: 'id-display', label: 'Alias' },
        ],
        data: { rows: [{ id: 'r1', cells: ['RUN-521', 'nightly'] }] },
      },
    },
  });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const table = nodes(prepared.spec.root).find(({ component }) => component === 'ki-data-table');
  const columns = JSON.parse(String(table?.props?.['columns'])) as { key: string }[];
  const [row] = JSON.parse(String(table?.props?.['rows'])) as Record<string, unknown>[];
  expect(row?.['id']).toBe('r1');
  expect(columns.map(({ key }) => row?.[key])).toEqual(['RUN-521', 'nightly']);
});

it.each(['chart', 'table'])('refuses a sparse dataset for the Dashboard %s', (slot) => {
  const authored = example('dashboard');
  const root = {
    ...authored.root,
    [slot]: { ...(authored.root[slot] as object), data: { source: 'runs' } },
  };
  const result = prepareUiSpec({ ...authored, root }, { resolveSource: () => Array<unknown>(2) });
  expect(result.diagnostics).toEqual([
    expect.objectContaining({ message: 'Source "runs" is missing or has incompatible rows' }),
  ]);
});

it('refuses an accessor in a host dataset without calling it', () => {
  const authored = example('dashboard');
  const root = {
    ...authored.root,
    chart: { ...(authored.root['chart'] as object), data: { source: 'runs' } },
  };
  const get = vi.fn(() => ({ label: 'Mon', value: 1 }));
  const rows = Object.defineProperty([], '0', { get });
  expect(prepareUiSpec({ ...authored, root }, { resolveSource: () => rows }).ok).toBe(false);
  expect(get).not.toHaveBeenCalled();
});

it('uses distinct patch addresses for both Agent Workspace text previews', () => {
  const authored = example('agent-workspace');
  const artifact = { ...(authored.root['artifact'] as Record<string, unknown>) };
  delete artifact['chart'];
  const prepare = (body: string) =>
    prepareUiSpec({
      ...authored,
      root: { ...authored.root, artifact: { ...artifact, kind: 'text', body } },
    });
  const targets = (body: string) => {
    const result = prepare(body);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    return nodes(result.spec.root)
      .filter(({ component }) => component === 'ki-artifact')
      .map(({ slots }) => (slots?.['preview']?.[0] as UiSpecNode | undefined)?.id);
  };
  const ids = targets('Initial analysis');
  expect(ids).toEqual([expect.any(String), expect.any(String)]);
  expect(new Set(ids).size).toBe(2);
  expect(targets('New analysis')).toEqual(ids);
});

it('limits Workspace artifacts to their preview and avoids a second open action in the sheet', () => {
  const prepared = prepareUiSpec(example('agent-workspace'));
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(
    all.filter(({ component }) => component === 'ki-artifact').map(({ props }) => props),
  ).toMatchObject([
    { 'preview-only': true, 'hide-open': true },
    { 'preview-only': true, 'hide-open': true },
  ]);
  expect(
    all.filter(({ component }) => component === 'ki-chart').map(({ props }) => props),
  ).toMatchObject([{ compact: true }, { compact: true }]);
});

it('keeps chat history opening available without exposing unbound management controls', () => {
  const prepared = prepareUiSpec(example('chat-welcome'));
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const history = nodes(prepared.spec.root).find(
    ({ component }) => component === 'ki-conversation-list',
  );
  expect(history).toMatchObject({ action: 'open', props: { 'read-only': true } });
});

it('expands embedded Chat Welcome to the width-aware shell in embedded mode', () => {
  const authored = example('chat-welcome');
  const prepared = prepareUiSpec({
    ...authored,
    root: { component: 'main', slots: { '': [authored.root] } },
  });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(all.filter(({ component }) => component === 'main')).toHaveLength(1);
  expect(all.find(({ component }) => component === 'ki-app-shell')?.props).toMatchObject({
    embedded: true,
    'collapse-at': '760px',
  });
});

it('gives the List Detail row pane one stable patch target when results empty out', () => {
  const authored = example('list-detail');
  const prepare = (list: object, current?: string) =>
    prepareUiSpec({
      ...authored,
      root: {
        ...authored.root,
        list,
        ...(current === undefined ? { view: 'list' } : { current }),
      },
    });
  const ids = (result: ReturnType<typeof prepare>) => {
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    const split = nodes(result.spec.root).find(({ component }) => component === 'ki-split-panel');
    const start = split?.slots?.['start']?.[0] as UiSpecNode | undefined;
    return start?.id;
  };
  const list = authored.root['list'] as object;
  const empty = { ...authored.root };
  delete empty['current'];
  const result = prepareUiSpec({
    ...authored,
    root: { ...empty, view: 'list', list: { ...list, data: { rows: [] } } },
  });
  const full = ids(prepare(list, 't1'));
  expect(full).toEqual(expect.any(String));
  expect(ids(result)).toBe(full);
});

it('makes the initially open Onboarding tour target focusable', () => {
  const authored = example('onboarding');
  const prepared = prepareUiSpec({
    ...authored,
    root: {
      ...authored.root,
      tour: {
        steps: [{ step: 'connect', title: 'Connected data', description: 'Data is ready.' }],
      },
    },
  });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  const target = all.find(({ component }) => component === 'ki-tour-step')?.props?.['for'];
  expect(all.find(({ id }) => id === target)).toMatchObject({
    component: 'li',
    props: { tabindex: '-1' },
  });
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

it('S1 counts only completed setup tasks and gives only the current step a primary action', () => {
  const authored = example('onboarding');
  const steps = [
    ...(authored.root['steps'] as object[]),
    {
      key: 'invite',
      title: 'Invite a teammate',
      state: 'todo',
      control: { label: 'Invite', action: 'invite' },
    },
  ];
  const prepared = prepareUiSpec({
    ...authored,
    actions: [...authored.actions, 'invite'],
    root: { ...authored.root, steps },
  });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(all.find(({ component }) => component === 'ki-progress')?.props).toMatchObject({
    value: 1,
    max: 3,
  });
  const primary = all.filter(({ props }) => props?.['variant'] === 'primary');
  expect(primary).toMatchObject([{ action: 'start', slots: { '': ['Ask the agent'] } }]);
  expect(
    nodes(
      nodeMatching(all, ({ props }) => props?.['data-ki-block-layout'] === 'step-current'),
    ).find(({ action }) => action === 'start'),
  ).toBe(primary[0]);
});

it('S2 connects each Report claim to its own source and refuses an unknown reference', () => {
  const authored = example('report');
  const root = {
    ...authored.root,
    sources: [
      { id: 'runs', title: 'Run history', snippet: 'Latency fell.' },
      { id: 'alerts', title: 'Alert history', snippet: 'One slow run remains.' },
    ],
    next: [{ text: 'Investigate the remaining slow run.', refs: ['alerts'] }],
  };
  const prepared = prepareUiSpec({ ...authored, root });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  const refs = new Map(
    all
      .filter(({ component }) => component === 'ki-source')
      .map(({ props }) => [props?.['source-id'], props?.['title']]),
  );
  expect(refs.size).toBe(2);
  const sourcesFor = (parent: UiSpecNode) =>
    nodes(parent)
      .filter(({ component }) => component === 'ki-citation')
      .map(({ props }) => refs.get(props?.['ref']));
  expect(
    sourcesFor(nodeMatching(all, ({ slots }) => slots?.['']?.[0] === 'Latency fell this week.')),
  ).toEqual(['Run history']);
  expect(sourcesFor(nodeMatching(all, ({ component }) => component === 'li'))).toEqual([
    'Alert history',
  ]);
  expect(sourcesFor(prepared.spec.root)).toEqual([
    'Run history',
    'Run history',
    'Run history',
    'Alert history',
  ]);
  expect(
    prepareUiSpec({
      ...authored,
      root: { ...root, lead: { text: 'Unsupported finding', refs: ['unknown'] } },
    }).ok,
  ).toBe(false);
});

it('S2 projects the selected row to the detail while keeping stable record addresses', () => {
  const authored = example('list-detail');
  const rows = [
    { id: 't1', cells: ['T1', 'Search index is stale', 'Open', 'Rebuild queued'] },
    { id: 'T-2', cells: ['T2', 'Export failed', 'Closed', 'Exports recovered'] },
  ];
  const render = (current: string, rows: { id: string; cells: string[] }[]) =>
    prepareUiSpec({
      ...authored,
      root: {
        ...authored.root,
        current,
        list: {
          ...(authored.root['list'] as object),
          columns: ['id', 'title', 'status', 'notes'],
          data: { rows },
        },
        detail: {
          ...(authored.root['detail'] as object),
          tabs: [
            { key: 'details', label: 'Details' },
            { key: 'notes', label: 'Notes', body: 'notes' },
          ],
        },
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
      expect.objectContaining({
        component: 'ki-tab-panel',
        props: { value: 'notes' },
        slots: { '': [{ component: 'p', slots: { '': ['Exports recovered'] } }] },
      }),
    ]),
  );
});

it('S1 names two Create Record groups and collects only their authored fields', () => {
  const authored = example('create-record');
  const sections = [
    ...(authored.root['sections'] as object[]),
    {
      key: 'data',
      title: 'Data',
      why: 'Choose a storage location.',
      fields: [{ key: 'region', type: 'text', label: 'Data region', required: true }],
    },
  ];
  const prepared = prepareUiSpec({ ...authored, root: { ...authored.root, sections } });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  const fieldIn = (group: string) =>
    nodes(nodeMatching(all, ({ props }) => props?.['aria-label'] === group)).find(
      ({ component }) => component === 'ki-input',
    );
  expect(fieldIn('Basics')?.props?.['label']).toBe('Name');
  expect(fieldIn('Data')?.props?.['label']).toBe('Data region');
  expect(all.find(({ action }) => action === 'create')?.collect).toEqual({
    'field-name': fieldIn('Basics')?.id,
    'field-region': fieldIn('Data')?.id,
  });
  expect(all.find(({ action }) => action === 'cancel')?.collect).toBeUndefined();
});

const recordSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', title: 'Name' },
    private: { type: 'boolean', title: 'Private workspace', default: true },
  },
  required: ['name'],
};

function schemaRecord(schema: unknown, fields?: unknown, defs: unknown = { basics: recordSchema }) {
  const authored = example('create-record');
  return {
    ...authored,
    root: {
      ...authored.root,
      // A spec is a data tree: no object may appear twice in it.
      defs: structuredClone(defs),
      sections: [
        {
          key: 'basics',
          title: 'Basics',
          why: 'Workspace identity.',
          schema: structuredClone(schema),
          ...(fields === undefined ? {} : { fields }),
        },
      ],
    },
  };
}

it.each([recordSchema, { $ref: '#/defs/basics' }])(
  'S6 expands a schema section inside the guarded form',
  (schema) => {
    const prepared = prepareUiSpec(schemaRecord(schema));
    if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
    const all = nodes(prepared.spec.root);
    const name = nodeMatching(all, ({ component }) => component === 'ki-input');
    const privacy = nodeMatching(all, ({ component }) => component === 'ki-switch');
    expect(name.props).toMatchObject({ label: 'Name', name: 'name', required: true });
    expect(privacy.props).toMatchObject({ checked: true, name: 'private' });
    expect(privacy.slots?.['']).toEqual(['Private workspace']);
    expect(all.find(({ action }) => action === 'create')?.collect).toEqual({
      'field-name': name.id,
      'field-private': privacy.id,
    });
  },
);

it.each([
  schemaRecord({ $ref: '#/defs/missing' }),
  schemaRecord({ $ref: 'https://example.com/schema' }),
  schemaRecord(recordSchema, [{ key: 'extra', type: 'text', label: 'Extra' }]),
  schemaRecord({ ...recordSchema, required: ['unknown'] }),
  schemaRecord({ ...recordSchema, additionalProperties: true }),
  schemaRecord({ ...recordSchema, properties: {} }),
  schemaRecord({ ...recordSchema, properties: { name: { type: 'string', default: false } } }),
])('S7 rejects an ambiguous or unsupported section schema', (authored) => {
  expect(prepareUiSpec(authored).ok).toBe(false);
});

it('S11 rejects duplicate keys across schema and inline sections', () => {
  const authored = schemaRecord(recordSchema);
  expect(
    prepareUiSpec({
      ...authored,
      root: {
        ...authored.root,
        sections: [
          ...authored.root.sections,
          {
            key: 'other',
            title: 'Other',
            why: 'Other details',
            fields: [{ key: 'name', type: 'text', label: 'Name' }],
          },
        ],
      },
    }).ok,
  ).toBe(false);
});

it('S13 forwards combobox search and option copy alongside an inline switch', () => {
  const authored = example('create-record');
  const prepared = prepareUiSpec({
    ...authored,
    root: {
      ...authored.root,
      sections: [
        {
          key: 'members',
          title: 'Members',
          why: 'Invite people.',
          fields: [
            { key: 'private', type: 'switch', label: 'Private workspace', value: true },
            {
              key: 'invite',
              type: 'combobox',
              label: 'Invite',
              placeholder: 'Search people',
              options: [{ key: 'ana', label: 'Ana', description: 'ana@example.com' }],
            },
          ],
        },
      ],
    },
  });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  expect(nodeMatching(all, ({ component }) => component === 'ki-switch').props).toMatchObject({
    checked: true,
  });
  expect(nodeMatching(all, ({ component }) => component === 'ki-combobox').props).toMatchObject({
    placeholder: 'Search people',
  });
  expect(nodeMatching(all, ({ component }) => component === 'ki-option').props).toMatchObject({
    description: 'ana@example.com',
  });
});

it('accepts numeric retention choices without treating them as field identifiers', () => {
  const authored = example('create-record');
  const root = {
    ...authored.root,
    sections: [
      {
        key: 'data',
        title: 'Data',
        why: 'Choose how long to keep records.',
        fields: [
          {
            key: 'retention',
            type: 'radio',
            label: 'Retention',
            value: '90',
            options: ['30', '90', '365'].map((key) => ({ key, label: `${key} days` })),
          },
        ],
      },
    ],
  };
  const prepared = prepareUiSpec({ ...authored, root });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const radio = nodes(prepared.spec.root).find(({ component }) => component === 'ki-radio-group');
  expect(radio?.props).toMatchObject({ name: 'retention', value: '90' });
  expect(radio?.slots?.['']).toMatchObject(
    ['30', '90', '365'].map((value) => ({ props: { value } })),
  );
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

it('S7 expands typed Dashboard records without changing the legacy column defaults', () => {
  const authored = example('dashboard');
  const prepared = prepareUiSpec({
    ...authored,
    root: {
      ...authored.root,
      table: {
        title: 'Recent runs',
        pageSize: 4,
        tones: { Passed: 'success' },
        columns: [
          { key: 'name', label: 'Run' },
          { key: 'status', label: 'Status', type: 'status' },
          { key: 'tokens', label: 'Tokens', type: 'number', sortable: true },
          { key: 'time', label: 'Time', numeric: true, unit: 'ms' },
        ],
        data: { rows: [{ id: 'r1', cells: ['Search', 'Passed', 18240, 842] }] },
      },
    },
  });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const table = nodes(prepared.spec.root).find(({ component }) => component === 'ki-data-table');
  expect(table?.props).toMatchObject({
    'page-size': 4,
    tones: '{"Passed":"success"}',
  });
  expect(JSON.parse(String(table?.props?.['columns']))).toEqual([
    { key: 'name', label: 'Run', type: 'text' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'tokens', label: 'Tokens', type: 'number', sortable: true },
    { key: 'time', label: 'Time', type: 'number', numeric: true, unit: 'ms' },
  ]);
  const legacy = prepareUiSpec(authored);
  if (!legacy.ok) throw new Error(JSON.stringify(legacy.diagnostics));
  expect(
    nodes(legacy.spec.root).find(({ component }) => component === 'ki-data-table')?.props,
  ).toMatchObject({ 'page-size': 5, columns: '[{"key":"name","label":"Run","type":"text"}]' });
});

it.each([
  { pageSize: 0 },
  { pageSize: 6 },
  { tones: { Passed: 'invalid' } },
  { columns: [{ key: 'name', label: 'Run', type: 'html' }] },
  { columns: [{ key: 'name', label: 'Run', sortable: 'true' }] },
])('S7 rejects malformed table presentation %j', (table) => {
  const authored = example('dashboard');
  expect(
    prepareUiSpec({
      ...authored,
      root: {
        ...authored.root,
        table: { ...(authored.root['table'] as object), ...table },
      },
    }).ok,
  ).toBe(false);
});

it('S9 places segment citations directly after the related text and validates every ref', () => {
  const authored = example('report');
  const segments = [
    { text: 'Latency fell by 29%.', refs: ['runs'] },
    { text: ' Cache warm-up saved 80 ms.', refs: ['deploy'] },
  ];
  const root = {
    ...authored.root,
    // A spec is a data tree: each claim gets its own copy of the segments.
    lead: { segments: structuredClone(segments) },
    next: [{ segments: structuredClone(segments) }],
    sources: [
      ...(authored.root['sources'] as object[]),
      { id: 'deploy', title: 'Deploy log', snippet: 'Cache warm-up saved 80 ms.' },
    ],
  };
  const prepared = prepareUiSpec({ ...authored, root });
  if (!prepared.ok) throw new Error(JSON.stringify(prepared.diagnostics));
  const all = nodes(prepared.spec.root);
  const refs = all
    .filter(({ component }) => component === 'ki-source')
    .map((source) => source.props?.['source-id']);
  const claim = all.find(({ slots }) => slots?.['']?.[0] === segments[0]?.text);
  expect(claim?.slots?.['']).toEqual([
    segments[0]?.text,
    expect.objectContaining({ component: 'ki-citation', props: { ref: refs[0] } }),
    segments[1]?.text,
    expect.objectContaining({ component: 'ki-citation', props: { ref: refs[1] } }),
  ]);
  expect(
    prepareUiSpec({
      ...authored,
      root: { ...root, lead: { segments: [{ text: 'Unsupported', refs: ['missing'] }] } },
    }).ok,
  ).toBe(false);
  expect(
    prepareUiSpec({
      ...authored,
      root: { ...root, lead: { segments: [{ text: 'Unsupported' }] } },
    }).ok,
  ).toBe(false);
});

it('S6 S7 S8 expands optional List Detail presentations and validates referenced columns and choices', () => {
  const spec = example('list-detail');
  const root = {
    ...spec.root,
    create: { label: 'New ticket', action: 'create', icon: 'plus' },
    list: { ...(spec.root['list'] as object), badgeTones: { Open: 'info' } },
    filter: {
      ...(spec.root['filter'] as object),
      options: {
        key: 'status',
        label: 'Status',
        presentation: 'chips',
        multiple: true,
        choices: [
          { value: 'open', label: 'Open' },
          { value: 'mine', label: 'Assigned to me' },
        ],
        value: ['open'],
      },
    },
    detail: {
      ...(spec.root['detail'] as object),
      idField: 'id',
      fields: [
        { key: 'status', label: 'Status', presentation: 'badge' },
        { key: 'title', label: 'Reporter', presentation: 'avatar' },
      ],
      overflow: { label: 'More actions', items: [{ label: 'Resolve', action: 'resolve' }] },
    },
  };
  const actions = spec.actions;
  const result = prepareUiSpec({ ...spec, actions, root });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  const all = nodes(result.spec.root);
  expect(all.find(({ component }) => component === 'ki-filter-bar')?.props).toMatchObject({
    quick: true,
    results: 1,
  });
  expect(all.find(({ component }) => component === 'ki-badge')?.props).toEqual({
    size: 'sm',
    tone: 'info',
  });
  expect(all.find(({ component }) => component === 'ki-avatar')?.props).toMatchObject({
    size: 'xs',
  });
  expect(all.find(({ component }) => component === 'ki-menu-item')).toMatchObject({
    props: { value: 't1' },
    action: { 'ki-activate': 'resolve' },
  });
  for (const invalid of [
    { ...root, detail: { ...root.detail, idField: 'unknown' } },
    { ...root, list: { ...root.list, badgeTones: { Open: 'invalid' } } },
    {
      ...root,
      filter: { ...root.filter, options: { ...root.filter.options, value: ['unknown'] } },
    },
    { ...root, filter: { ...root.filter, options: { ...root.filter.options, multiple: false } } },
  ])
    expect(prepareUiSpec({ ...spec, actions, root: invalid }).ok).toBe(false);
  expect(
    prepareUiSpec({ ...spec, actions: spec.actions.filter((action) => action !== 'resolve'), root })
      .ok,
  ).toBe(false);
});

it('keeps earlier List Detail specs valid without the new presentation keys or icons', () => {
  vi.stubGlobal(Symbol.for('kimen.icon-registry.v1'), new Map());
  const spec = example('list-detail');
  const result = prepareUiSpec({
    ...spec,
    root: {
      ...spec.root,
      create: { label: 'New ticket', action: 'create' },
      filter: { label: 'Ticket filters', searchLabel: 'Search tickets', action: 'filter' },
      list: {
        label: 'Tickets',
        open: 'open',
        empty: 'No matching tickets',
        title: 'title',
        meta: ['id'],
        badge: 'status',
        columns: ['id', 'title', 'status'],
        data: { rows: [{ id: 't1', cells: ['T1', 'Search index is stale', 'Open'] }] },
      },
      detail: {
        label: 'Ticket details',
        fields: [{ key: 'status', label: 'Status' }],
        tabs: [{ key: 'details', label: 'Details' }],
      },
    },
  });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  const all = nodes(result.spec.root);
  expect(
    all.find(({ component }) => component === 'ki-filter-bar')?.props?.['quick'],
  ).toBeUndefined();
  expect(all.find(({ component }) => component === 'ki-badge')?.props?.['tone']).toBeUndefined();
  expect(all.find(({ component }) => component === 'ki-description')?.slots?.['']).toEqual([
    'Open',
  ]);
});

it('S11 expands optional artifact metadata and event glyph, with a sandboxed HTML source', () => {
  const spec = example('agent-workspace');
  const artifact = { ...(spec.root['artifact'] as Record<string, unknown>) };
  delete artifact['chart'];
  const result = prepareUiSpec({
    ...spec,
    root: {
      ...spec.root,
      conversation: {
        label: 'Conversation',
        messages: [{ key: 'query', role: 'event', text: 'Queried runs', iconName: 'database' }],
      },
      artifact: {
        ...artifact,
        kind: 'html',
        subtitle: 'From the runs table',
        body: '<p>Draft</p>',
      },
    },
  });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  const all = nodes(result.spec.root);
  expect(all.find(({ component }) => component === 'ki-message')?.props).toMatchObject({
    'icon-name': 'database',
  });
  const artifactProps = all
    .filter(({ component }) => component === 'ki-artifact')
    .map(({ props }) => props);
  expect(artifactProps).toMatchObject([
    { subtitle: 'From the runs table', srcdoc: '<p>Draft</p>' },
    { subtitle: 'From the runs table', srcdoc: '<p>Draft</p>' },
  ]);
  expect(
    prepareUiSpec({ ...spec, root: { ...spec.root, artifact: { ...artifact, kind: 'html' } } }).ok,
  ).toBe(false);
});

it('S12 accepts a workspace without an artifact', () => {
  const spec = example('agent-workspace');
  const root = { ...spec.root };
  delete root['artifact'];
  const result = prepareUiSpec({ ...spec, root });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  const tags = nodes(result.spec.root).map(({ component }) => component);
  expect(tags).toContain('ki-prompt-input');
  expect(tags).toContain('ki-conversation');
  expect(tags).not.toContain('ki-artifact');
  expect(tags).not.toContain('ki-dialog');
  expect(tags).not.toContain('ki-split-panel');
});
