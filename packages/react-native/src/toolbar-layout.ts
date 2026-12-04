/** Keep the longest prefix that fits beside the overflow action. */
export function toolbarVisibleCount(
  widths: readonly number[],
  available: number,
  gap: number,
  overflow: number,
): number {
  const full = widths.reduce((sum, width) => sum + width + gap, -gap);
  if (full <= available) return widths.length;
  let used = overflow;
  return widths.findIndex((width) => {
    used += width + gap;
    return used > available;
  });
}
