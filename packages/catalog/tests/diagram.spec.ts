import { expect, it } from 'vitest';

import { type UiSpec, validateUiSpec } from '../src/index.js';

const props = {
  heading: 'Order lifecycle',
  description: 'An order is checked before shipping.',
  source: 'flowchart TD\nA[Order] --> B[Ship]',
  view: 'source',
};

it('accepts a diagram with source, accessible metadata, and a view', () => {
  const spec = { version: 1, root: { component: 'ki-diagram', props } } satisfies UiSpec;
  expect(validateUiSpec(spec)).toEqual({ ok: true, issues: [] });
});

it.each(['source', 'heading', 'description'] as const)('requires %s in guarded specs', (key) => {
  const remaining = Object.fromEntries(Object.entries(props).filter(([name]) => name !== key));
  const result = validateUiSpec({
    version: 1,
    root: { component: 'ki-diagram', props: remaining },
  });
  expect(result.ok).toBe(false);
  expect(result.issues).toHaveLength(1);
});

it.each([{ view: 'edit' }, { innerHTML: '<b>HTML</b>' }, { source: 123 }])(
  'rejects undeclared or mistyped diagram props %j',
  (invalid) => {
    const result = validateUiSpec({
      version: 1,
      root: { component: 'ki-diagram', props: { ...props, ...invalid } },
    });
    expect(result.ok).toBe(false);
  },
);
