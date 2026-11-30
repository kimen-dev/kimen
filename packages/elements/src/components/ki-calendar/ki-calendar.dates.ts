import {
  addMonths,
  daysForMonth,
  fromIso,
  isoDate,
  todayDate,
} from '../ki-date-picker/ki-date-picker.dates';

import type { KiCalendarEventData, KiCalendarRange, KiCalendarView } from './ki-calendar';

interface ParsedCalendarEvent extends KiCalendarEventData {
  first: string;
  last: string;
  time: Date | undefined;
}

function shiftDays(date: string, count: number): string {
  const value = fromIso(date);
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().split('T')[0] ?? date;
}

function boundedDate(candidate: string, direction: number): string {
  return isoDate(candidate) ?? (direction < 0 ? '0001-01-01' : '9999-12-31');
}

export function changeCalendarPeriod(
  date: string,
  view: KiCalendarView,
  direction: number,
): string {
  if (view === 'month') return addMonths(date, direction);
  return boundedDate(shiftDays(date, direction * (view === 'week' ? 7 : 1)), direction);
}

export function calendarPeriod(
  date: string,
  view: KiCalendarView,
  first: number,
): { rows: (string | undefined)[][]; range: KiCalendarRange } {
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

export function parseCalendarEvent(event: KiCalendarEventData): ParsedCalendarEvent | undefined {
  if (!event.id.trim() || !event.title.trim() || !event.start) return undefined;
  const time = timestamp(event.start);
  const first = time ? todayDate(time) : isoDate(event.start);
  if (!first) return undefined;
  if (!event.end) return { ...event, first, last: first, time };
  const endTime = timestamp(event.end);
  const endDate = endTime ? todayDate(endTime) : isoDate(event.end);
  if (!endDate || endDate < first || (time && endTime && endTime <= time)) return undefined;
  const excludesLastDay =
    !endTime ||
    (endTime.getHours() === 0 &&
      endTime.getMinutes() === 0 &&
      endTime.getSeconds() === 0 &&
      endTime.getMilliseconds() === 0);
  const last = excludesLastDay ? shiftDays(endDate, -1) : endDate;
  return last < first ? undefined : { ...event, first, last, time };
}

export function eventsInDay(events: ParsedCalendarEvent[], day: string): ParsedCalendarEvent[] {
  return events
    .filter(({ first, last }) => first <= day && last >= day)
    .sort(
      (left, right) => (left.time?.getTime() ?? -Infinity) - (right.time?.getTime() ?? -Infinity),
    );
}
