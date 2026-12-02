import { expect, it } from 'vitest';

import { matchesFrameState, pixelDistance } from './frame-pixels.js';

it('recognizes a small marker despite a slight color shift across the whole frame', () => {
  const expected = new Uint8ClampedArray(256).fill(100);
  const other = new Uint8ClampedArray(256).fill(102);
  const decoded = other.slice();
  expected.set([230, 230, 230], 0);
  decoded.set([230, 230, 230], 0);

  expect(pixelDistance(decoded, expected)).toBeGreaterThan(pixelDistance(decoded, other));
  expect(matchesFrameState(decoded, expected, other)).toBe(true);
  expect(matchesFrameState(other, expected, other)).toBe(false);
});

it('rejects a pair of stills without visibly distinct pixels', () => {
  const expected = Uint8ClampedArray.of(100, 100, 100, 255);
  const other = Uint8ClampedArray.of(102, 102, 102, 255);

  expect(matchesFrameState(expected, expected, other)).toBe(false);
});
