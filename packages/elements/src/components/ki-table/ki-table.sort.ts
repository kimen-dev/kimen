import type { KiTableSortDirection } from './ki-table';

export function nextSortDirection(current: string | null): KiTableSortDirection {
  return current === 'ascending' ? 'descending' : 'ascending';
}

export function sortGlyph(direction: string | null): 'arrow-up' | 'arrow-down' | 'arrow-up-down' {
  return direction === 'ascending'
    ? 'arrow-up'
    : direction === 'descending'
      ? 'arrow-down'
      : 'arrow-up-down';
}
