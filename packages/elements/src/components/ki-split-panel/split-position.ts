export function splitPosition(position: number, min: number, max: number): number {
  const lower = Number.isFinite(min) ? Math.min(100, Math.max(0, min)) : 20;
  const upper = Number.isFinite(max) ? Math.max(lower, Math.min(100, max)) : Math.max(lower, 80);
  const value = Number.isFinite(position) ? position : 40;
  return Math.min(upper, Math.max(lower, value));
}
