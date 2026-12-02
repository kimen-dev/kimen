// Keep the runtime bound aligned with the catalog maximum for count and current.
const MAX_POSITIONS = 20;

export function normalizeIndicatorCount(count: number | undefined): number {
  const total = Math.floor(Number(count));
  return Number.isFinite(total) ? Math.max(0, Math.min(total, MAX_POSITIONS)) : 0;
}

export function normalizeIndicatorCurrent(current: number | undefined, count: number): number {
  const index = Math.floor(Number(current));
  return Math.min(count, Number.isFinite(index) ? Math.max(1, index) : 1);
}
