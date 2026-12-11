import { expect, it } from 'vitest';
import { sparklineBars, sparklinePath, sparklineValues } from './sparkline-data';

it('parses both authored forms and ignores non-finite observations', () => {
  expect(sparklineValues('1,,NaN,-2,Infinity,3.5')).toEqual([1, -2, 3.5]);
  expect(sparklineValues([1, NaN, 2])).toEqual([1, 2]);
});

it('centers a flat series and draws its endpoint in reading order', () => {
  expect(sparklinePath([5, 5], 64, 18, false).end).toEqual([61, 9]);
  expect(sparklinePath([5, 5], 64, 18, true).end).toEqual([3, 9]);
});

it('S7 S8 scales bars from one zero baseline', () => {
  expect(sparklineBars([1, 2, 4])).toEqual([
    { start: 0.75, size: 0.25 },
    { start: 0.5, size: 0.5 },
    { start: 0, size: 1 },
  ]);
  expect(sparklineBars([-1, 1])).toEqual([
    { start: 0.5, size: 0.5 },
    { start: 0, size: 0.5 },
  ]);
  expect(sparklineBars([-1, -2])).toEqual([
    { start: 0, size: 0.5 },
    { start: 0, size: 1 },
  ]);
  expect(sparklineBars([0, 0])).toEqual([
    { start: 0, size: 0 },
    { start: 0, size: 0 },
  ]);
});
