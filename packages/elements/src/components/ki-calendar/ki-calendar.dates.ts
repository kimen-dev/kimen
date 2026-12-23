import {
  addMonths,
  daysForMonth,
  fromIso,
  isoDate,
  todayDate,
} from '../ki-date-picker/ki-date-picker.dates';

interface CalendarEventFields {
  id: string;
  title: string;
  start: string;
  end?: string | undefined;
}

type CalendarView = (typeof calendarViews)[number];

interface ParsedCalendarEventFields {
  first: string;
  last: string;
  time: Date | undefined;
  endTime?: Date | undefined;
}

function shiftDays(date: string, count: number): string {
  const value = fromIso(date);
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().split('T')[0] ?? date;
}

function boundedDate(candidate: string, direction: number): string {
  return isoDate(candidate) ?? (direction < 0 ? '0001-01-01' : '9999-12-31');
}

export function changeCalendarPeriod(date: string, view: CalendarView, direction: number): string {
  if (view === 'month') return addMonths(date, direction);
  return boundedDate(shiftDays(date, direction * (view === 'week' ? 7 : 1)), direction);
}

export function calendarPeriod(
  date: string,
  view: CalendarView,
  first: number,
): { rows: (string | undefined)[][]; range: { start: string; end: string } } {
  if (view === 'day') {
    return { rows: [[date]], range: { start: date, end: shiftDays(date, 1) } };
  }
  if (view === 'week') {
    const offset = (fromIso(date).getUTCDay() - first + 7) % 7;
    const week = Array.from({ length: 7 }, (_, index) => isoDate(shiftDays(date, index - offset)));
    return {
      rows: [week],
      range: {
        start: week.find((day) => day !== undefined) ?? date,
        end: shiftDays(date, 7 - offset),
      },
    };
  }
  const month = date.slice(0, 7);
  const start = `${month}-01`;
  const end = month === '9999-12' ? '+010000-01-01' : addMonths(start, 1);
  const rows = daysForMonth(start, first)
    .map((row) => row.map((day) => (day?.startsWith(month) ? day : undefined)))
    .filter((row) => row.some(Boolean));
  return { rows, range: { start, end } };
}

function timestamp(value: string): Date | undefined {
  if (
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?$/u.test(
      value,
    ) ||
    !isoDate(value.slice(0, 10))
  )
    return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function parseCalendarEvent<T extends CalendarEventFields>(
  event: T,
): (T & ParsedCalendarEventFields) | undefined {
  if (!event.id.trim() || !event.title.trim() || !event.start) return undefined;
  const time = timestamp(event.start);
  const first = time ? todayDate(time) : isoDate(event.start);
  if (!first) return undefined;
  if (!event.end) return { ...event, first, last: first, time };
  const endTime = timestamp(event.end);
  const endDate = endTime ? todayDate(endTime) : isoDate(event.end);
  if (!endDate || endDate < first || (time && endTime && endTime <= time)) return undefined;
  // The local day can begin after 00:00 when an offset changes at midnight.
  const last = endTime ? todayDate(new Date(endTime.getTime() - 1)) : shiftDays(endDate, -1);
  return last < first ? undefined : { ...event, first, last, time, endTime };
}

export function eventsInDay<T extends ParsedCalendarEventFields>(events: T[], day: string): T[] {
  return events
    .filter(({ first, last }) => first <= day && last >= day)
    .sort(
      (left, right) => (left.time?.getTime() ?? -Infinity) - (right.time?.getTime() ?? -Infinity),
    );
}

export const monthEventLimit = 2;

export const calendarViews = ['month', 'week', 'day'] as const;

export function calendarView(view: string | undefined): CalendarView {
  return calendarViews.find((candidate) => candidate === view) ?? 'month';
}

export function calendarAnchor(date: string | undefined, now?: Date): string {
  return isoDate(date) ?? todayDate(now);
}

interface CalendarTimingLabels {
  allDayLabel: string;
  continuesLabel: string;
  continuesUntilLabel: string;
}

export function calendarEventTiming(
  event: ParsedCalendarEventFields,
  day: string,
  time: Intl.DateTimeFormat,
  { allDayLabel, continuesLabel, continuesUntilLabel }: CalendarTimingLabels,
): string {
  if (!event.time) return allDayLabel;
  if (event.first === day) return time.format(event.time);
  if (event.endTime && todayDate(event.endTime) === day) {
    return continuesUntilLabel.replaceAll('{time}', time.format(event.endTime));
  }
  return continuesLabel;
}

export function calendarEventSeries(calendar: string | undefined): number {
  let series = 0;
  for (const char of calendar ?? '') series = (series + (char.codePointAt(0) ?? 0)) % 4;
  return series;
}

/** The heading of the visible period: a month, one day, or the days of a week. */
export function calendarTitle(
  view: CalendarView,
  anchor: string,
  rows: readonly (readonly (string | undefined)[])[],
  formats: { month: Intl.DateTimeFormat; full: Intl.DateTimeFormat },
): string {
  if (view === 'month') return formats.month.format(fromIso(anchor));
  if (view === 'day') return formats.full.format(fromIso(anchor));
  const days = (rows[0] ?? []).filter((day): day is string => day !== undefined);
  const first = fromIso(days[0] ?? anchor);
  const last = fromIso(days.at(-1) ?? anchor);
  // Hermes, React Native's engine, has no formatRange.
  const range = (formats.full as { formatRange?: Intl.DateTimeFormat['formatRange'] }).formatRange;
  return range
    ? range.call(formats.full, first, last)
    : `${formats.full.format(first)} – ${formats.full.format(last)}`;
}
