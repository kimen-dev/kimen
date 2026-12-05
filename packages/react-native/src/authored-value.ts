/** Resolve a submitted value independently of accessibility and display. */
export function resolveAuthoredValue(
  value: string | undefined,
  text: string,
  label?: string,
): string {
  return value ?? (text.trim() || (label?.trim() ?? ''));
}
