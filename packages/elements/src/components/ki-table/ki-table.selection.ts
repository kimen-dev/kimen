/** A selectable record has a nonempty key unique within the current body. */
export function tableRecordKey<T>(
  key: string | null | undefined,
  records: ReadonlyMap<string, T>,
): string | undefined {
  return key?.trim() && !records.has(key) ? key : undefined;
}

export function tableRecords<T extends { dataKey?: string | undefined }>(
  rows: readonly T[],
): ReadonlyMap<string, T> {
  const records = new Map<string, T>();
  for (const row of rows) {
    const key = tableRecordKey(row.dataKey, records);
    if (key !== undefined) records.set(key, row);
  }
  return records;
}

export function reconcileSelection<T>(
  before: ReadonlyMap<string, T>,
  after: ReadonlyMap<string, T>,
  selected: ReadonlySet<string>,
  initiallySelected: (row: T) => boolean,
): Set<string> {
  const keys = new Set<string>();
  for (const [key, row] of after) {
    if (selected.has(key) || (!before.has(key) && initiallySelected(row))) keys.add(key);
  }
  return keys;
}

export function updateSelection<T>(
  records: ReadonlyMap<string, T>,
  selected: ReadonlySet<string>,
  key: string | null,
  checked: boolean,
): string[] {
  return [...records.keys()].filter((row) =>
    key === null || key === row ? checked : selected.has(row),
  );
}

export function selectionState<T>(
  records: ReadonlyMap<string, T>,
  selected: ReadonlySet<string>,
): boolean | 'mixed' {
  return selected.size === 0 ? false : selected.size === records.size ? true : 'mixed';
}

export function tableRowLabel(template: string, key: string, header?: string): string {
  const text = header?.trim() ?? '';
  return template.replaceAll('{row}', () => (text === '' ? key : text));
}
