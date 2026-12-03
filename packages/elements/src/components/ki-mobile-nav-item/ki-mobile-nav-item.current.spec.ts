// @spec:119-ki-mobile-nav
import { expect, it } from 'vitest';
import { currentDestination } from './ki-mobile-nav-item.current';

it('S5 uses the authored destination state in preference to the generated link state', () => {
  expect(currentDestination(true)).toBe(true);
  expect(currentDestination(true, false)).toBe(false);
  expect(currentDestination(false, true)).toBe(true);
});
