import { expect, it } from 'vitest';

import { type Catalog, createLiveSurface, renderUiSpec } from '../src/index.js';

const tag = 'ki-opt-in-defaults';
const catalog = {
  catalogSchemaVersion: '1',
  components: {
    [tag]: {
      tag,
      description: 'Opt-in test tag.',
      whenToUse: 'To exercise default-on props.',
      whenNotToUse: 'For production rendering.',
      props: { controls: { type: 'boolean', default: true, description: 'Show controls.' } },
      events: {},
      slots: {},
    },
  },
} satisfies Catalog;

it('preserves explicit false at initial render through the selected catalog', () => {
  const surface = document.createElement('div');
  expect(
    renderUiSpec(
      { version: 1, root: { component: tag, props: { controls: false } } },
      { catalog, surface },
    ).ok,
  ).toBe(true);
  expect(surface.firstElementChild?.getAttribute('controls')).toBe('false');
});

it('applies true, false and omission to the same mounted node', () => {
  const surface = document.createElement('div');
  const live = createLiveSurface({ catalog, surface });
  expect(
    live.apply({
      ops: [{ op: 'insert', node: { component: tag, id: 'one', props: { controls: true } } }],
    }).ok,
  ).toBe(true);
  const control = surface.firstElementChild;
  expect(control?.getAttribute('controls')).toBe('');
  expect(live.apply({ ops: [{ op: 'set', id: 'one', props: { controls: false } }] }).ok).toBe(true);
  expect(control?.getAttribute('controls')).toBe('false');
  expect(live.apply({ ops: [{ op: 'set', id: 'one', props: { controls: null } }] }).ok).toBe(true);
  expect(control?.hasAttribute('controls')).toBe(false);
  expect(surface.firstElementChild).toBe(control);
});
