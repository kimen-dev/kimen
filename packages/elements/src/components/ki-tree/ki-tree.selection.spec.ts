import { expect, it } from 'vitest';

import {
  reconcileTreeChecks,
  type TreeCheckRow,
  branchCheck,
  type TreeCheck,
} from './ki-tree.selection';

const examples: { children: TreeCheck[]; expected: TreeCheck }[] = [
  { children: [], expected: 'false' },
  { children: ['false', 'false'], expected: 'false' },
  { children: ['true', 'true'], expected: 'true' },
  { children: ['true', 'false'], expected: 'mixed' },
  { children: ['mixed'], expected: 'mixed' },
];

it.each(examples)('summarizes $children as $expected', ({ children, expected }) => {
  expect(branchCheck(children)).toBe(expected);
});

it('S3 cascades checks through enabled descendants before summarizing a branch', () => {
  const leaf: TreeCheckRow = { checked: 'false', disabled: false, children: [] };
  const disabled: TreeCheckRow = { checked: 'false', disabled: true, children: [] };
  const branch: TreeCheckRow = { checked: 'true', disabled: false, children: [leaf, disabled] };
  reconcileTreeChecks([branch, leaf, disabled], 'multiple', [branch]);
  expect([branch.checked, leaf.checked, disabled.checked]).toEqual(['true', 'true', 'false']);
});
