import { expect, it } from 'vitest';
import { sparklinePath, sparklineValues } from './sparkline-data';

it('parses both authored forms and ignores non-finite observations', () => {
  expect(sparklineValues('1,,NaN,-2,Infinity,3.5')).toEqual([1, -2, 3.5]);
  expect(sparklineValues([1, NaN, 2])).toEqual([1, 2]);
});

it('centers a flat series and draws its endpoint in reading order', () => {
  expect(sparklinePath([5, 5], 64, 18, false).end).toEqual([61, 9]);
  expect(sparklinePath([5, 5], 64, 18, true).end).toEqual([3, 9]);
});
