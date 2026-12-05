/** Resolve a submitted value independently of accessibility and display. */
export function resolveAuthoredValue(
  value: string | undefined,
  text: string,
  label?: string,
): string | undefined {
  if (value !== undefined) return value;
  const inferred = text.trim() || label?.trim();
  return inferred === '' ? undefined : inferred;
}
