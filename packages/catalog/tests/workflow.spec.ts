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
  expect(renderUiSpec({ version: 1, root }, { surface }).ok).toBe(true);
  const workflow = surface.querySelector('ki-workflow');
  expect(workflow?.getAttribute('edges')).toBe(root.props.edges);
  expect(workflow?.querySelectorAll('ki-workflow-node')).toHaveLength(2);
  expect(workflow?.querySelector('[step-id="classify"]')?.getAttribute('heading')).toBe(
    'Classify ticket',
  );
  const entry = catalog.components['ki-workflow'];
  expect(entry?.activationEvent).toBe('ki-node-activate');
  expect(Object.keys(entry?.events ?? {})).toEqual(['ki-node-activate']);
});

it('S15 rejects editing and enforces the declared step fields', () => {
  const edit = validateUiSpec({
    version: 1,
    root: { ...root, props: { ...root.props, editable: true } },
  });
  expect(edit.ok).toBe(false);
  expect(edit.issues).toEqual(
    expect.arrayContaining([expect.objectContaining({ code: 'unknown-prop' })]),
  );
  const incomplete = validateUiSpec({
    version: 1,
    root: {
      ...root,
      slots: { '': [{ component: 'ki-workflow-node', props: { status: 'unknown' } }] },
    },
  });
  expect(incomplete.ok).toBe(false);
});
