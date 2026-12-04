import { expect, it } from 'vitest';
import { chartSelection } from './chart-selection';

it('keeps the original row and preserves false and zero as scalar keys', () => {
  const row = { month: false, value: 0 };
  const datum = { row, category: false, value: 0, series: { key: 0, label: 'Revenue', slot: 1 } };
  expect(chartSelection(datum)).toEqual({ datum: row, category: false, series: 0, value: 0 });
  expect(chartSelection(datum)?.datum).toBe(row);
});

it('ignores absent categories and uses the label for the default series', () => {
  const row = { value: 52 };
  const value = { row, value: 52, series: { key: null, label: 'Revenue', slot: 0 } };
  expect(chartSelection(undefined)).toBeUndefined();
  expect(chartSelection({ ...value, category: null })).toBeUndefined();
  expect(chartSelection({ ...value, category: 'April' })).toEqual({
    datum: row,
    category: 'April',
    series: 'Revenue',
    value: 52,
  });
});
