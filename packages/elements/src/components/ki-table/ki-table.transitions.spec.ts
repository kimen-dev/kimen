import { expect, it } from 'vitest';
import {
  tableRecords,
  reconcileSelection,
  updateSelection,
  selectionState,
} from './ki-table.selection';
import { sortRequest } from './ki-table.sort';

it('requests the next direction but ignores a missing or blank column key', () => {
  expect(sortRequest('requests', 'ascending')).toEqual({
    key: 'requests',
    direction: 'descending',
  });
  expect(sortRequest('name', 'descending')).toEqual({ key: 'name', direction: 'ascending' });
  expect(sortRequest('name', null)).toEqual({ key: 'name', direction: 'ascending' });
  expect(sortRequest('  ', null)).toBeUndefined();
});

it('reports mixed and bulk selections in displayed order for distinct, nonempty keys', () => {
  const rows = tableRecords([
    { dataKey: 'search' },
    { dataKey: 'billing' },
    { dataKey: 'search' },
    { dataKey: ' ' },
  ]);
  const mixed = updateSelection(rows, new Set(), 'billing', true);
  expect(mixed).toEqual(['billing']);
  expect(selectionState(rows, new Set(mixed))).toBe('mixed');
  expect(updateSelection(rows, new Set(mixed), null, true)).toEqual(['search', 'billing']);
  expect(updateSelection(rows, new Set(['search', 'billing']), null, false)).toEqual([]);
});

it('retains existing keys and admits authored initial selection only for new keys', () => {
  const before = tableRecords<{ dataKey: string; selected?: boolean }>([
    { dataKey: 'billing' },
    { dataKey: 'search' },
    { dataKey: 'other' },
  ]);
  const after = tableRecords([
    { dataKey: 'search', selected: true },
    { dataKey: 'billing' },
    { dataKey: 'new', selected: true },
  ]);
  expect(
    reconcileSelection(
      before,
      after,
      new Set(['billing', 'other']),
      (row) => row.selected === true,
    ),
  ).toEqual(new Set(['billing', 'new']));
});
