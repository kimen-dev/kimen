export interface KiTimeSlot {
  readonly start: string;
  readonly end?: string | undefined;
  readonly available: boolean;
}

export interface Appointment {
  readonly start: string;
  readonly from: Date;
  readonly to: Date;
  readonly available: boolean;
}

export interface AppointmentDay {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly slots: Appointment[];
}

const ISO_INSTANT =
  /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

function instant(value: unknown): Date | undefined {
  if (typeof value !== 'string') return undefined;
  const match = ISO_INSTANT.exec(value);
  if (!match) return undefined;
  const date = new Date(value);
  const localDate = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || Number(match[3]) !== localDate.getUTCDate())
    return undefined;
  return date;
}

export function readSlots(json: string | null | undefined): readonly KiTimeSlot[] {
  if (!json) return [];
  try {
    const value: unknown = JSON.parse(json);
    if (!Array.isArray(value)) return [];
    return value.flatMap((item: unknown) => {
      if (
        !item ||
        typeof item !== 'object' ||
        !('start' in item) ||
        typeof item.start !== 'string' ||
        !('available' in item) ||
        typeof item.available !== 'boolean'
      )
        return [];
      if ('end' in item && typeof item.end !== 'string') return [];
      return [
        {
          start: item.start,
          end: 'end' in item ? (item.end as string) : undefined,
          available: item.available,
        },
      ];
    });
  } catch {
    return [];
  }
}

export function supportedZone(zone: string | null | undefined): string | undefined {
  if (!zone) return undefined;
  try {
    return new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function schedule(
  slots: readonly KiTimeSlot[],
  duration: number,
  locale: string | undefined,
  timeZone: string,
): AppointmentDay[] {
  const full = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone });
  const short = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', timeZone });
  const key = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone });
  const days = new Map<string, AppointmentDay>();
  const appointments = new Map<number, Appointment>();
  const minutes = Number.isFinite(duration) && duration > 0 ? duration : 30;
  for (const { start, end, available } of slots) {
    const from = instant(start);
    if (!from || appointments.has(from.getTime())) continue;
    const to = end === undefined ? new Date(from.getTime() + minutes * 60_000) : instant(end);
    if (!to || !Number.isFinite(to.getTime()) || to <= from) continue;
    appointments.set(from.getTime(), { start, from, to, available });
  }
  for (const slot of [...appointments.values()].sort(
    (a, b) => a.from.getTime() - b.from.getTime(),
  )) {
    const id = key.format(slot.from);
    const day = days.get(id) ?? {
      id,
      name: full.format(slot.from),
      shortName: short.format(slot.from),
      slots: [],
    };
    day.slots.push(slot);
    days.set(id, day);
  }
  return [...days.values()];
}

interface AppointmentFormats {
  readonly time: (date: Date) => string;
  readonly timeWithOffset: (date: Date) => string;
  readonly range: (appointment: Appointment, daySlots: readonly Appointment[]) => string;
}

export function appointmentFormats(
  locale: string | undefined,
  timeZone: string,
): AppointmentFormats {
  const formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeZone });
  const time: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', timeZone };
  const day: Intl.DateTimeFormatOptions = { ...time, day: 'numeric', month: 'short' };
  const formatTime = new Intl.DateTimeFormat(locale, time);
  const formatRangeDay = new Intl.DateTimeFormat(locale, day);
  // Some native Intl implementations expose shortOffset through the supported
  // time-zone-name set but reject it in the formatter constructor.
  function offsetFormat(options: Intl.DateTimeFormatOptions) {
    try {
      return new Intl.DateTimeFormat(locale, { ...options, timeZoneName: 'shortOffset' });
    } catch {
      return new Intl.DateTimeFormat(locale, { ...options, timeZoneName: 'short' });
    }
  }
  const formatTimeOffset = offsetFormat(time);
  const formatDayOffset = offsetFormat(day);
  const offset = (date: Date) =>
    formatTimeOffset.formatToParts(date).find(({ type }) => type === 'timeZoneName')?.value;
  return {
    time: (date: Date) => formatTime.format(date),
    timeWithOffset: (date: Date) => formatTimeOffset.format(date),
    range({ from, to }, daySlots) {
      const sameDay = formatDate.format(from) === formatDate.format(to);
      const startOffset = offset(from);
      const localStart = formatTime.format(from);
      const showOffset =
        startOffset !== offset(to) ||
        daySlots.some(
          (slot) =>
            formatTime.format(slot.from) === localStart && offset(slot.from) !== startOffset,
        );
      const format = showOffset
        ? sameDay
          ? formatTimeOffset
          : formatDayOffset
        : sameDay
          ? formatTime
          : formatRangeDay;
      // Not formatRange: it pads and abbreviates its own way, so the summary
      // would read differently from the buttons.
      return `${format.format(from)} – ${format.format(to)}`;
    },
  };
}

export function appointmentLabels(
  slots: readonly Appointment[],
  formats: AppointmentFormats,
): string[] {
  const labels = slots.map(({ from }) => formats.time(from));
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return slots.map(({ from }, index) => {
    const label = labels[index] ?? '';
    return (counts.get(label) ?? 0) > 1 ? formats.timeWithOffset(from) : label;
  });
}
