export function nextSortDirection(current: string | null | undefined): 'ascending' | 'descending' {
  return current === 'ascending' ? 'descending' : 'ascending';
}

export function sortGlyph(
  direction: string | null | undefined,
): 'arrow-up' | 'arrow-down' | 'arrow-up-down' {
  return direction === 'ascending'
    ? 'arrow-up'
    : direction === 'descending'
      ? 'arrow-down'
      : 'arrow-up-down';
}

export function sortRequest(
  key: string | null | undefined,
  direction: string | null | undefined,
): { key: string; direction: 'ascending' | 'descending' } | undefined {
  return key?.trim() ? { key, direction: nextSortDirection(direction) } : undefined;
}
