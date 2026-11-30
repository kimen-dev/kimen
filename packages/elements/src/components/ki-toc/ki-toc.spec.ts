import { expect, it } from 'vitest';

import { headingSelector } from './heading-selector';

it('accepts a level or inclusive ordered range and falls back for malformed values', () => {
  expect(headingSelector('4')).toBe('h4');
  expect(headingSelector('2 - 4')).toBe('h2,h3,h4');
  expect(headingSelector('4-2')).toBe('h2,h3');
  expect(headingSelector('2,script')).toBe('h2,h3');
});

it('uses the default for a removed Stencil string attribute', () => {
  expect(headingSelector(null)).toBe('h2,h3');
});
