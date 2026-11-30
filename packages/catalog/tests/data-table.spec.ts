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
  for (const type of ['ki-selection-change', 'ki-bulk-action', 'ki-row-activate']) {
    grid?.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
  }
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
