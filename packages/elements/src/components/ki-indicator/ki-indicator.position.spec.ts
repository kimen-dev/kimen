import { expect, it } from 'vitest';
import { normalizeIndicatorCount, normalizeIndicatorCurrent } from './ki-indicator.position';

it('normalizes missing, fractional, excessive and malformed positions', () => {
  expect(normalizeIndicatorCount(undefined)).toBe(0);
  expect(normalizeIndicatorCount(23)).toBe(20);
  expect(normalizeIndicatorCount(5.9)).toBe(5);
  expect(normalizeIndicatorCurrent(100, 20)).toBe(20);
  expect(normalizeIndicatorCurrent(3.8, 5)).toBe(3);
  expect(normalizeIndicatorCurrent(Number.NaN, 5)).toBe(1);
  expect(normalizeIndicatorCurrent(-2, 5)).toBe(1);
});
