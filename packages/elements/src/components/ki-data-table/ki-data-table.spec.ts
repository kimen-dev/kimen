import { describe, expect, it } from 'vitest';
import { gridDestination, tablePage } from './ki-data-table.model';

const columns = [
  { key: 'name', label: 'Service', sortable: true },
  { key: 'duration', label: 'Duration', type: 'number', sortable: true },
  { key: 'date', label: 'Date', type: 'date', sortable: true },
  { key: 'state', label: 'Status', type: 'status' },
] as const;
const rows = [
  { id: 'a', name: 'Search', duration: 418, date: '2025-11-03', state: 'Failed' },
  { id: 'b', name: 'Billing API', duration: 63, date: '2025-10-11', state: 'Passed' },
  { id: 'c', name: 'Auth API', duration: 12, date: '2025-10-10', state: 'Failed' },
  { id: 'd', name: 'Web', duration: null, date: '2025-02-31', state: 'Passed' },
] as const;
const filter = { key: 'state', label: 'Status', options: ['Passed', 'Failed'] };
const query = { q: '', filters: [], sort: null, page: 1 };

describe('data table page', () => {
  it('uses the intersection of search and filter and clamps the page', () => {
    const view = tablePage(
      rows,
      columns,
      filter,
      { ...query, q: 'api', filters: ['Failed'], page: 9 },
      2,
    );
    expect(view).toMatchObject({ rows: [rows[2]], page: 1, pages: 1, total: 1, from: 1, to: 1 });
  });

  it('orders raw numeric values and keeps missing values at the end in both directions', () => {
    for (const [direction, keys] of [
      ['ascending', ['c', 'b', 'a', 'd']],
      ['descending', ['a', 'b', 'c', 'd']],
    ] as const) {
      const view = tablePage(
        rows,
        columns,
        undefined,
        { ...query, sort: { key: 'duration', direction } },
        5,
      );
      expect(view.rows.map((row) => row.id)).toEqual(keys);
    }
    expect(rows.map((row) => row.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('compares valid date timestamps rather than their characters', () => {
    const dated = [
      { id: 'late', date: '2025-11-30T08:00:00-03:00' },
      { id: 'early', date: '2025-11-30T09:00:00Z' },
    ];
    const view = tablePage(
      dated,
      columns,
      undefined,
      { ...query, sort: { key: 'date', direction: 'ascending' } },
      5,
    );
    expect(view.rows.map((row) => row.id)).toEqual(['early', 'late']);
  });

  it('reports server offset and does not search or slice the supplied page again', () => {
    const view = tablePage([rows[1]], columns, filter, { ...query, q: 'missing', page: 2 }, 3, 4);
    expect(view).toMatchObject({ rows: [rows[1]], page: 2, pages: 2, total: 4, from: 4, to: 4 });
  });

  it('deduplicates keys, discards blank IDs and reports a zero range for an empty page', () => {
    expect(
      tablePage([rows[0], { ...rows[0] }, { id: '' }], columns, undefined, query, 10).total,
    ).toBe(1);
    expect(tablePage([], columns, undefined, query, 5)).toMatchObject({ from: 0, to: 0, total: 0 });
  });
});

describe('grid navigation', () => {
  it('uses physical arrow directions and keeps navigation at the edges', () => {
    const start = { row: 1, column: 0 };
    expect(gridDestination('ArrowRight', start, 8, 3, true, false, 3)).toEqual(start);
    expect(gridDestination('ArrowLeft', start, 8, 3, true, false, 3)).toEqual({
      row: 1,
      column: 1,
    });
    expect(gridDestination('ArrowUp', { row: 0, column: 1 }, 8, 3, false, false, 3)).toEqual({
      row: 0,
      column: 1,
    });
  });

  it('supports row, grid and viewport boundaries', () => {
    const start = { row: 3, column: 1 };
    expect(gridDestination('Home', start, 8, 3, false, false, 3)).toEqual({ row: 3, column: 0 });
    expect(gridDestination('End', start, 8, 3, false, true, 3)).toEqual({ row: 7, column: 2 });
    expect(gridDestination('PageDown', start, 8, 3, false, false, 3)).toEqual({
      row: 6,
      column: 1,
    });
    expect(gridDestination('PageUp', start, 8, 3, false, false, 5)).toEqual({ row: 0, column: 1 });
    expect(gridDestination('Tab', start, 8, 3, false, false, 3)).toBeUndefined();
  });
});

it.each([undefined, 230])('clamps a local or server page to 100 records (total=%s)', (total) => {
  const records = Array.from({ length: 230 }, (_, index) => ({ id: String(index) }));
  const result = tablePage(records, columns, undefined, query, 1000, total);
  expect(result).toMatchObject({ page: 1, pages: 3, total: 230, from: 1, to: 100 });
  expect(result.rows).toHaveLength(100);
});
