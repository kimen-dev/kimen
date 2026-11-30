export function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected the display component fixture to exist');
  return value;
}
