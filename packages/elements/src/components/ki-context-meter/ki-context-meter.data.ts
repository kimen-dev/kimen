import { clampValue } from '../ki-progress/ki-progress.math';

export interface KiContextSegment {
  label: string;
  value: number;
}

export function normalizeContext(
  used: number,
  max: number,
): { capacity: number; value: number; share: number } {
  const capacity = Number.isFinite(max) && max > 0 ? max : 0;
  const value = clampValue(used, capacity);
  return { capacity, value, share: capacity ? value / capacity : 0 };
}

export function normalizeSegments(segments: readonly unknown[], used: number): KiContextSegment[] {
  const result: KiContextSegment[] = [];
  let remaining = used;
  for (const segment of segments) {
    if (!remaining) break;
    if (
      !segment ||
      typeof segment !== 'object' ||
      !('label' in segment) ||
      !('value' in segment) ||
      typeof segment.label !== 'string' ||
      typeof segment.value !== 'number'
    )
      continue;
    const value = clampValue(segment.value, remaining);
    if (!value) continue;
    result.push({ label: segment.label, value });
    remaining -= value;
  }
  return result;
}
