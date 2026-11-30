import { expect, it } from 'vitest';

import { splitPosition } from './split-position';

it('clamps fractional positions, invalid positions and crossed limits', () => {
  expect(splitPosition(10.5, 20, 90)).toBe(20);
  expect(splitPosition(31.5, 20, 90)).toBe(31.5);
  expect(splitPosition(Number.NaN, 20, 90)).toBe(40);
  expect(splitPosition(40, 70, 30)).toBe(70);
  expect(splitPosition(120, -20, 160)).toBe(100);
});
