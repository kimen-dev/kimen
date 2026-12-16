export function readIntegerAttribute(value: string | null): number | undefined {
  const text = value?.trim() ?? '';
  if (!/^[+-]?\d+$/u.test(text)) return undefined;
  const integer = Number(text);
  return Number.isInteger(integer) ? integer : undefined;
}
