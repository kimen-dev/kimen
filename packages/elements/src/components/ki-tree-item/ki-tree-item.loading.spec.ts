// @spec:122-ki-tree
import { expect, it } from 'vitest';
import { shouldRequestTreeChildren } from './ki-tree-item.loading';

it('S4 requests once for an expanded empty lazy branch that can be used', () => {
  expect(shouldRequestTreeChildren(false, true, true, false, 0)).toBe(true);
  expect(shouldRequestTreeChildren(true, true, true, false, 0)).toBe(false);
  expect(shouldRequestTreeChildren(false, true, true, false, 1)).toBe(false);
  expect(shouldRequestTreeChildren(false, true, true, true, 0)).toBe(false);
});
