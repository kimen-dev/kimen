type ListSelection = 'none' | 'single' | 'multiple';

export function normalizeListSelection(mode: string): ListSelection {
  return mode === 'single' || mode === 'multiple' ? mode : 'none';
}

export function selectionValues(value: string | string[] | null): string[] {
  return typeof value === 'string' ? [value] : Array.isArray(value) ? [...value] : [];
}

export function listSelectionValue(
  mode: ListSelection,
  selected: string[],
): string | string[] | null {
  if (mode === 'multiple') return selected;
  return mode === 'single' ? (selected[0] ?? null) : null;
}

export function preferredSingleRow<T extends { selected: boolean }>(
  rows: readonly T[],
  preferred: T | undefined,
  isAvailable: (row: T) => boolean,
): T | undefined {
  return preferred?.selected && rows.includes(preferred)
    ? preferred
    : (rows.find((row) => row.selected && isAvailable(row)) ?? rows.find((row) => row.selected));
}
