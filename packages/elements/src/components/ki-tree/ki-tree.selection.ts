export type TreeCheck = 'true' | 'false' | 'mixed';

/** Summarize the check states of a branch's enabled direct children. */
export function branchCheck(states: readonly TreeCheck[]): TreeCheck {
  const first = states[0] ?? 'false';
  return states.every((state) => state === first) ? first : 'mixed';
}

export interface TreeCheckRow {
  checked: TreeCheck;
  disabled: boolean;
  children: readonly TreeCheckRow[];
}

function cascade(row: TreeCheckRow, checked: TreeCheck): void {
  if (row.disabled) return;
  row.checked = checked;
  for (const child of row.children) cascade(child, checked);
}

/** Reconcile the flat pre-order roster after authored or user selection changes. */
export function reconcileTreeChecks<T extends TreeCheckRow>(
  rows: readonly T[],
  mode: 'single' | 'multiple',
  requested: readonly T[],
): void {
  if (mode === 'single') {
    const selected =
      requested.find((row) => row.checked === 'true') ?? rows.find((row) => row.checked === 'true');
    for (const row of rows) row.checked = row === selected ? 'true' : 'false';
    return;
  }
  // A branch cascade can overwrite a later request in the same authored batch.
  for (const [row, checked] of requested.map((row) => [row, row.checked] as const)) {
    cascade(row, checked);
  }
  for (const row of rows.slice().reverse()) {
    const children = row.children.filter((child) => !child.disabled);
    if (!row.disabled && children.length > 0)
      row.checked = branchCheck(children.map((child) => child.checked));
  }
}

export function canExpandTreeRow(
  row: { disabled: boolean; branch: boolean; expanded: boolean },
  expanded: boolean,
): boolean {
  return !row.disabled && row.branch && row.expanded !== expanded;
}
