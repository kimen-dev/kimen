// @spec:185-ki-data-table
import { expect, it, vi } from 'vitest';
import { type ActionEvent, renderUiSpec, validateUiSpec } from '../src/index.js';

const props = {
  caption: 'Deployments',
  columns: JSON.stringify([{ key: 'name', label: 'Service', type: 'text', sortable: true }]),
  rows: JSON.stringify([{ id: 'api', name: 'Billing API' }]),
  activatable: true,
  selectable: true,
};

const serverQuery = {
  q: 'billing',
  filters: ['Healthy'],
  sort: { key: 'name', direction: 'descending' },
  page: 2,
};

function reportServerQuery(detail: unknown) {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const root = {
    component: 'ki-data-table',
    props: { ...props, server: true },
    action: { 'ki-query-change': 'query' },
  };
  expect(renderUiSpec({ version: 1, root, actions: ['query'] }, { surface, onAction }).ok).toBe(
    true,
  );
  surface
    .querySelector('ki-data-table')
    ?.dispatchEvent(new CustomEvent('ki-query-change', { detail }));
  return onAction;
}

it('S16 forwards the complete server query through its declared action', () => {
  const detail = {
    ...serverQuery,
    filters: [...serverQuery.filters],
    sort: { ...serverQuery.sort, rows: ['ignored'] },
    rows: ['ignored'],
  };
  const onAction = reportServerQuery(detail);
  detail.filters.push('later');
  detail.sort.key = 'later';
  expect(onAction.mock.calls.map(([event]) => [event.action, event.data, event.detail])).toEqual([
    ['query', serverQuery, serverQuery],
  ]);
});

it('S16 preserves the cleared server query', () => {
  const query = { q: '', filters: [], sort: null, page: 1 };
  expect(reportServerQuery(query)).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'query', data: query, detail: query }),
  );
});

it.each([
  ['overlong search', { q: 'x'.repeat(1_025) }],
  ['overlong filter', { filters: ['x'.repeat(129)] }],
  ['too many filters', { filters: Array.from({ length: 101 }, () => 'Healthy') }],
  ['a query beyond the relay cap', { filters: Array.from({ length: 70 }, () => 'x'.repeat(128)) }],
  ['overlong sort key', { sort: { ...serverQuery.sort, key: 'x'.repeat(129) } }],
  ['inherited sort key', { sort: Object.create(serverQuery.sort) as object }],
  ['unknown sort direction', { sort: { ...serverQuery.sort, direction: 'sideways' } }],
  ['nonfinite page', { page: Infinity }],
  ['unsafe page', { page: Number.MAX_SAFE_INTEGER + 1 }],
  ['fractional page', { page: 1.5 }],
  ['zero page', { page: 0 }],
])('S19 withholds a server query with %s', (_name, invalid) => {
  expect(reportServerQuery({ ...serverQuery, ...invalid })).not.toHaveBeenCalled();
});

it('S16 renders JSON data props and reports only explicitly bound selection and activation', () => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const root = {
    component: 'ki-data-table',
    props,
    action: { 'ki-row-activate': 'open', 'ki-selection-change': 'select' },
  };
  const rendered = renderUiSpec(
    { version: 1, root, actions: ['open', 'select'] },
    { surface, onAction },
  );
  expect(rendered.ok).toBe(true);
  const grid = surface.querySelector('ki-data-table');
  expect(grid?.getAttribute('columns')).toBe(props.columns);
  expect(grid?.getAttribute('rows')).toBe(props.rows);
  grid?.dispatchEvent(new CustomEvent('ki-selection-change', { detail: { keys: ['api'] } }));
  grid?.dispatchEvent(
    new CustomEvent('ki-bulk-action', { detail: { action: 'Inspect', keys: ['api'] } }),
  );
  grid?.dispatchEvent(new CustomEvent('ki-row-activate', { detail: { key: 'api' } }));
  expect(onAction.mock.calls.map(([event]) => event.action)).toEqual(['select', 'open']);

  const undeclared = validateUiSpec({ version: 1, root, actions: ['select'] });
  expect(undeclared.ok).toBe(false);
  expect(undeclared.issues.some((issue) => issue.code === 'undeclared-action')).toBe(true);
});

it.each([
  ['columns', '[{"key":"name","label":"Name","type":"html"}]'],
  ['columns', '[{"key":"name","label":"Name","format":{"style":"accounting"}}]'],
  ['columns', '[{"key":"name","label":"Name","format":{"dateStyle":"iso"}}]'],
  ['columns', '[{"key":"name","label":"Name","onclick":"handler"}]'],
  ['rows', '[{"name":"Billing"}]'],
  ['rows', '[{"id":"api","name":{"html":"<p>Text</p>"}}]'],
  ['rows', '[{"id":"api"},{"id":"api"}]'],
  ['filter', '{"key":"name","label":"Name","options":[1]}'],
  ['tones', '{"Passed":"lime"}'],
  ['row-actions', 'Inspect'],
])('S17 rejects invalid %s JSON (%s)', (prop, value) => {
  const result = validateUiSpec({
    version: 1,
    root: { component: 'ki-data-table', props: { ...props, [prop]: value } },
  });
  expect(result.ok).toBe(false);
  expect(result.issues).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: 'invalid-prop-type', path: `root.props.${prop}` }),
    ]),
  );
});

it('S16 distinguishes row activation, selection, and named actions without copying record data', () => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const root = {
    component: 'ki-data-table',
    props,
    action: {
      'ki-row-activate': 'open',
      'ki-selection-change': 'select',
      'ki-row-action': 'operate',
      'ki-bulk-action': 'bulk',
    },
  };
  expect(
    renderUiSpec(
      { version: 1, root, actions: ['open', 'select', 'operate', 'bulk'] },
      { surface, onAction },
    ).ok,
  ).toBe(true);
  const grid = surface.querySelector('ki-data-table');
  const keys = ['api', 'search'];
  grid?.dispatchEvent(new CustomEvent('ki-row-activate', { detail: { key: 'api', rows: [] } }));
  grid?.dispatchEvent(new CustomEvent('ki-row-activate', { detail: { key: 'search' } }));
  grid?.dispatchEvent(new CustomEvent('ki-selection-change', { detail: { keys } }));
  grid?.dispatchEvent(
    new CustomEvent('ki-row-action', { detail: { action: 'Inspect', key: 'api' } }),
  );
  grid?.dispatchEvent(new CustomEvent('ki-bulk-action', { detail: { action: 'Re-run', keys } }));
  keys.push('later');
  expect(onAction.mock.calls.map(([event]) => [event.action, event.data])).toEqual([
    ['open', { key: 'api' }],
    ['open', { key: 'search' }],
    ['select', { keys: ['api', 'search'] }],
    ['operate', { action: 'Inspect', key: 'api' }],
    ['bulk', { action: 'Re-run', keys: ['api', 'search'] }],
  ]);
});

it.each([
  { keys: Array.from({ length: 101 }, () => 'api') },
  { keys: ['x'.repeat(129)] },
  { keys: Array.from({ length: 100 }, () => '\u202e'.repeat(128)) },
  { keys: [{ id: 'api' }] },
  { keys: Array(1) },
  Object.create({ keys: ['api'] }) as object,
])('S19 withholds out-of-contract selection data', (detail) => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  expect(
    renderUiSpec(
      {
        version: 1,
        root: { component: 'ki-data-table', props, action: { 'ki-selection-change': 'select' } },
        actions: ['select'],
      },
      { surface, onAction },
    ).ok,
  ).toBe(true);
  surface
    .querySelector('ki-data-table')
    ?.dispatchEvent(new CustomEvent('ki-selection-change', { detail }));
  expect(onAction).not.toHaveBeenCalled();
});

it.each([
  ['missing unit', { style: 'unit' }],
  ['invalid unit', { style: 'unit', unit: 'bananas' }],
  ['missing currency', { style: 'currency' }],
  ['malformed currency code', { style: 'currency', currency: 'US' }],
  ['reversed digit bounds', { minimumFractionDigits: 4, maximumFractionDigits: 2 }],
])('S17 rejects a number format with %s', (_name, format) => {
  const columns = JSON.stringify([{ key: 'amount', label: 'Amount', type: 'number', format }]);
  const result = validateUiSpec({
    version: 1,
    root: { component: 'ki-data-table', props: { ...props, columns } },
  });
  expect(result.issues).toEqual(
    expect.arrayContaining([expect.objectContaining({ path: 'root.props.columns' })]),
  );
});

it.each([
  [
    'columns',
    (n: number) =>
      JSON.stringify(
        Array.from({ length: n }, (_, i) => ({ key: `c${String(i)}`, label: 'Value' })),
      ),
    20,
  ],
  [
    'rows',
    (n: number) => JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: `r${String(i)}` }))),
    500,
  ],
  ['page-size', (n: number) => n, 100],
  [
    'row-actions',
    (n: number) => JSON.stringify(Array.from({ length: n }, (_, i) => `Action ${String(i)}`)),
    8,
  ],
] as const)('S18 accepts %s at the cap and rejects values beyond it', (name, value, cap) => {
  const spec = (n: number) => ({
    version: 1,
    root: { component: 'ki-data-table', props: { ...props, [name]: value(n) } },
  });
  expect(validateUiSpec(spec(cap)).ok).toBe(true);
  expect(validateUiSpec(spec(cap + 1)).issues).toEqual(
    expect.arrayContaining([expect.objectContaining({ path: `root.props.${name}` })]),
  );
});
