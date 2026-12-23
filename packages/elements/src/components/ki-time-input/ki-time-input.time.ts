const MINUTES_IN_HOUR = 60;
const LAST_MINUTE = 23 * MINUTES_IN_HOUR + 59;

interface TimeBounds {
  min: number;
  max: number;
}

interface TimeLocale {
  format(minutes: number): string;
  parse(text: string): number | undefined;
}

export function parseCanonicalTime(value: string): number | undefined {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/u.exec(value);
  return match ? Number(match[1]) * MINUTES_IN_HOUR + Number(match[2]) : undefined;
}

export function formatCanonicalTime(minutes: number): string {
  const hour = String(Math.floor(minutes / MINUTES_IN_HOUR)).padStart(2, '0');
  const minute = String(minutes % MINUTES_IN_HOUR).padStart(2, '0');
  return `${hour}:${minute}`;
}

export function timeBounds(min: string | undefined, max: string | undefined): TimeBounds {
  return {
    min: parseCanonicalTime(min ?? '') ?? 0,
    max: parseCanonicalTime(max ?? '') ?? LAST_MINUTE,
  };
}

export function timeSlots({ min, max }: TimeBounds, step: number): number[] {
  const interval = Number.isInteger(step) && step > 0 ? step : 30;
  const slots: number[] = [];
  for (let time = min; time <= max; time += interval) {
    slots.push(time);
  }
  return slots;
}

function timeFormatter(
  locale: string | undefined,
  fallback: string | undefined,
): Intl.DateTimeFormat {
  const options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  };
  try {
    const locales = locale ? [locale, ...(fallback ? [fallback] : [])] : fallback;
    return new Intl.DateTimeFormat(locales, options);
  } catch {
    return new Intl.DateTimeFormat(fallback, options);
  }
}

function withoutDirectionMarks(text: string): string {
  return text.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '');
}

// Lower case, without spaces, direction marks or the dots of "a.m.".
function compact(text: string): string {
  return withoutDirectionMarks(text)
    .replace(/\s+/gu, '')
    .toLowerCase()
    .replace(/(\p{L})\./gu, '$1');
}

export function createTimeLocale(locale: string | undefined, fallback?: string): TimeLocale {
  const formatter = timeFormatter(locale, fallback);
  const { hourCycle, numberingSystem, locale: resolvedLocale } = formatter.resolvedOptions();
  const number = new Intl.NumberFormat(resolvedLocale, { numberingSystem, useGrouping: false });
  const digits = new Map(
    Array.from({ length: 10 }, (_, index) => [number.format(index), String(index)]),
  );
  const morning = formatter.formatToParts(0);
  const part = (parts: Intl.DateTimeFormatPart[], wanted: string): string =>
    compact(parts.find(({ type }) => type === wanted)?.value ?? '');
  // The locale's own day periods, and the Latin ones people type on any page.
  const periods = [
    [part(morning, 'dayPeriod'), 'am', 'a'],
    [part(formatter.formatToParts(12 * 60 * 60 * 1000), 'dayPeriod'), 'pm', 'p'],
  ];
  const separator = morning[morning.findIndex(({ type }) => type === 'hour') + 1]?.value;
  const literals = morning.filter(({ type }) => type === 'literal');

  return {
    format: (minutes) => formatter.format(minutes * 60 * 1000),
    // An hour alone, or an hour and two minute digits with or without a
    // separator. Without a day period the hour is read on the 24-hour clock.
    parse(text) {
      let rest = compact(text).replace(/./gu, (character) => digits.get(character) ?? character);
      let period: number | undefined;
      periods.forEach((names, index) => {
        const name = names.find((item) => item && (rest.startsWith(item) || rest.endsWith(item)));
        if (period === undefined && name) {
          period = index;
          rest = rest.replace(name, '');
        }
      });
      for (const { value } of literals) {
        rest = rest.replace(compact(value), value === separator ? ':' : '');
      }
      const match = /^(\d{1,2})(?:[.:h]?(\d{2})|h)?$/u.exec(rest);
      if (!match) return undefined;
      let hour = Number(match[1]);
      const minute = Number(match[2] ?? 0);
      if (period !== undefined) {
        if (hour > 12 || (hour === 0 && hourCycle !== 'h11')) return undefined;
        hour = (hour % 12) + period * 12;
      } else if (hour === 24 && hourCycle === 'h24') {
        hour = 0;
      }
      return hour > 23 || minute >= MINUTES_IN_HOUR ? undefined : hour * MINUTES_IN_HOUR + minute;
    },
  };
}

type TimeIssue = 'badInput' | 'valueMissing' | 'rangeUnderflow' | 'rangeOverflow';

export function timeConstraint(
  text: string,
  minutes: number | undefined,
  required: boolean,
  minimum?: string,
  maximum?: string,
): TimeIssue | undefined {
  if (minutes === undefined) {
    if (text.trim()) return 'badInput';
    return required ? 'valueMissing' : undefined;
  }
  const { min, max } = timeBounds(minimum, maximum);
  if (minutes < min) return 'rangeUnderflow';
  return minutes > max ? 'rangeOverflow' : undefined;
}

export function committedTime(minutes: number | undefined): string {
  return minutes === undefined ? '' : formatCanonicalTime(minutes);
}

export function timeHighlight(
  slots: readonly number[],
  minutes: number | undefined,
  fromEnd: boolean,
): number {
  const index = minutes === undefined ? -1 : slots.indexOf(minutes);
  return index >= 0 ? index : fromEnd ? slots.length - 1 : 0;
}
