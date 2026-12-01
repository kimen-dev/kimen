export function headingSelector(levels: string | null | undefined): string {
  if (levels == null) return 'h2,h3';
  const match = /^([1-6])(?:\s*-\s*([1-6]))?$/u.exec(levels.trim());
  const start = Number(match?.[1]);
  const end = Number(match?.[2] ?? match?.[1]);
  if (!start || start > end) return 'h2,h3';
  return Array.from({ length: end - start + 1 }, (_, index) => `h${String(start + index)}`).join(
    ',',
  );
}
