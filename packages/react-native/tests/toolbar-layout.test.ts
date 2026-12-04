import { expect, it } from '@jest/globals';
import { toolbarVisibleCount } from '../src/toolbar-layout.js';

it('keeps all actions when they fit without an overflow control', () => {
  expect(toolbarVisibleCount([44, 44], 92, 4, 44)).toBe(2);
});

it('reserves the overflow trigger and preserves the longest ordered prefix', () => {
  expect(toolbarVisibleCount([44, 48, 52], 100, 4, 44)).toBe(1);
  expect(toolbarVisibleCount([44, 48, 52], 48, 4, 44)).toBe(0);
});
