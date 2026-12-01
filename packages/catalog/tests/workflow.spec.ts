// @spec:241-ki-workflow
import { expect, it } from 'vitest';

import { type Catalog, catalogData, renderUiSpec, validateUiSpec } from '../src/index.js';

const catalog: Catalog = catalogData;
const root = {
  component: 'ki-workflow',
  props: { label: 'Urgent tickets', edges: JSON.stringify([{ from: 'ticket', to: 'classify' }]) },
  slots: {
    '': [
      {
        component: 'ki-workflow-node',
        props: { 'step-id': 'ticket', heading: 'New ticket', type: 'Trigger' },
      },
      {
        component: 'ki-workflow-node',
        props: {
          'step-id': 'classify',
          heading: 'Classify ticket',
          type: 'Agent',
          status: 'running',
        },
      },
    ],
  },
} as const;

it('S15 validates and renders the declarative read-only workflow', () => {
  const surface = document.createElement('main');
  const list = { ...root, props: { ...root.props, 'list-view': true } };
  expect(renderUiSpec({ version: 1, root: list }, { surface }).ok).toBe(true);
  const workflow = surface.querySelector('ki-workflow');
  expect(workflow?.getAttribute('edges')).toBe(root.props.edges);
  expect(workflow?.hasAttribute('list-view')).toBe(true);
  expect(workflow?.querySelectorAll('ki-workflow-node')).toHaveLength(2);
  expect(workflow?.querySelector('[step-id="classify"]')?.getAttribute('heading')).toBe(
    'Classify ticket',
  );
  const entry = catalog.components['ki-workflow'];
  expect(entry?.activationEvent).toBe('ki-node-activate');
  expect(Object.keys(entry?.events ?? {})).toEqual(['ki-node-activate']);
});

it('S15 rejects editing', () => {
  const edit = validateUiSpec({
    version: 1,
    root: { ...root, props: { ...root.props, editable: true } },
  });
  expect(edit.ok).toBe(false);
  expect(edit.issues).toEqual(
    expect.arrayContaining([expect.objectContaining({ code: 'unknown-prop' })]),
  );
});

it.each(['step-id', 'heading'] as const)('S15 requires the step %s', (field) => {
  const props = Object.fromEntries(
    Object.entries(root.slots[''][1].props).filter(([name]) => name !== field),
  );
  const result = validateUiSpec({
    version: 1,
    root: { ...root, slots: { '': [root.slots[''][0], { component: 'ki-workflow-node', props }] } },
  });
  expect(result.issues).toContainEqual(
    expect.objectContaining({
      code: 'missing-required-prop',
      path: `root.slots.[1].props.${field}`,
    }),
  );
});

it('S15 rejects an unknown step status when all required fields are present', () => {
  const step = root.slots[''][1];
  const result = validateUiSpec({
    version: 1,
    root: {
      ...root,
      slots: { '': [root.slots[''][0], { ...step, props: { ...step.props, status: 'unknown' } }] },
    },
  });
  expect(result.issues).toContainEqual(
    expect.objectContaining({ code: 'invalid-prop-type', path: 'root.slots.[1].props.status' }),
  );
});

it.each([
  ['malformed JSON', '['],
  ['non-array JSON', '{}'],
  ['unknown state', '[{"from":"ticket","to":"classify","state":"pending"}]'],
  ['unknown field', '[{"from":"ticket","to":"classify","extra":true}]'],
  ['missing endpoint', '[{"from":"ticket"}]'],
  ['non-string label', '[{"from":"ticket","to":"classify","label":null}]'],
  ['unknown source', '[{"from":"unspecified","to":"classify"}]'],
  ['unknown target', '[{"from":"ticket","to":"unspecified"}]'],
  ['self connection', '[{"from":"ticket","to":"ticket"}]'],
  ['repeated connection', '[{"from":"ticket","to":"classify"},{"from":"ticket","to":"classify"}]'],
])('S15 rejects %s in guarded edges', (_case, edges) => {
  const result = validateUiSpec({ version: 1, root: { ...root, props: { ...root.props, edges } } });
  expect(result.ok).toBe(false);
  expect(result.issues[0]?.path).toMatch(/^root\.props\.edges/);
});

it.each([
  [
    'duplicate ID',
    { ...root.slots[''][1], props: { ...root.slots[''][1].props, 'step-id': 'ticket' } },
  ],
  ['non-step element', { component: 'ki-badge', slots: { '': ['Ignored'] } }],
  ['text', 'Ignored'],
])('S15 rejects %s in the default slot', (_case, child) => {
  const result = validateUiSpec({
    version: 1,
    root: {
      ...root,
      props: { label: root.props.label },
      slots: { '': [root.slots[''][0], child] },
    },
  });
  expect(result.ok).toBe(false);
  expect(result.issues[0]?.path).toMatch(/^root\.slots\.\[1\]/);
});
