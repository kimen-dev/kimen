/** Read a declarative array without treating malformed markup as component data. */
export function arrayData(
  value: readonly unknown[] | undefined,
  attribute: string | undefined,
): readonly unknown[] {
  if (Array.isArray(value)) return value;
  if (!attribute) return [];
  try {
    const parsed: unknown = JSON.parse(attribute);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
