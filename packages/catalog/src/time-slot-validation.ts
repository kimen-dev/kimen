const OFFSET_ISO =
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

function instant(value: unknown): number {
  if (typeof value !== 'string' || !OFFSET_ISO.test(value)) return NaN;
  const localDate = value.slice(0, 10);
  const midnight = new Date(`${localDate}T00:00:00Z`);
  if (!Number.isFinite(midnight.getTime()) || !midnight.toISOString().startsWith(localDate))
    return NaN;
  return Date.parse(value);
}

/** Guarded schedules are accepted as a whole; an empty schedule is meaningful. */
export function validTimeSlots(json: string): boolean {
  let slots: unknown;
  try {
    slots = JSON.parse(json);
  } catch {
    return false;
  }
  if (!Array.isArray(slots)) return false;
  const starts = new Set<number>();
  for (const slot of slots as unknown[]) {
    if (
      slot === null ||
      typeof slot !== 'object' ||
      !('start' in slot) ||
      !('available' in slot) ||
      typeof slot.available !== 'boolean' ||
      Object.keys(slot).some((key) => key !== 'start' && key !== 'available' && key !== 'end')
    )
      return false;
    const start = instant(slot.start);
    if (!Number.isFinite(start) || starts.has(start)) return false;
    if ('end' in slot) {
      const end = instant(slot.end);
      if (!Number.isFinite(end) || end <= start) return false;
    }
    starts.add(start);
  }
  return true;
}
