import { expect, it } from 'vitest';
import { scrollCollapsed } from './ki-fab.scroll';

it('keeps the previous presentation between scroll movements', () => {
  expect(scrollCollapsed(0, 10, false)).toBe(true);
  expect(scrollCollapsed(10, 10, true)).toBe(true);
  expect(scrollCollapsed(10, 0, true)).toBe(false);
});
