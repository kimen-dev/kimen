import { parseFormatDate } from '../../utils/format-date';
import type { ChartChannel, ChartValue } from './chart-types';

export function chartValue(
  value: ChartValue | undefined,
  channel: ChartChannel,
): ChartValue | undefined {
  if (channel.type === 'quantitative') {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }
  if (channel.type === 'temporal') {
    return typeof value === 'string' && parseFormatDate(value) ? value : undefined;
  }
  return value ?? undefined;
}

export function positionValue(value: ChartValue): number {
  if (typeof value === 'number') return value;
  return typeof value === 'string' ? (parseFormatDate(value)?.date.getTime() ?? 0) : 0;
}

export function channelFormatter(
  channel: ChartChannel,
  locale?: string,
  compact = false,
): (value: ChartValue) => string {
  try {
    if (channel.type === 'quantitative') {
      const options = channel.format;
      const number = new Intl.NumberFormat(locale, {
        ...options,
        style: options?.style ?? (options?.currency ? 'currency' : 'decimal'),
        ...(compact
          ? {
              notation: 'compact',
              maximumFractionDigits: Math.max(1, options?.minimumFractionDigits ?? 0),
            }
          : {}),
      });
      return (value: ChartValue) => number.format(Number(value));
    }
    if (channel.type === 'temporal') {
      const { dateStyle, timeStyle, timeZone } = channel.format ?? {};
      const options = { dateStyle: dateStyle ?? (timeStyle ? undefined : 'medium'), timeStyle };
      const date = new Intl.DateTimeFormat(locale, { ...options, timeZone });
      const day = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
      return (value: ChartValue) => {
        const parsed = typeof value === 'string' ? parseFormatDate(value) : undefined;
        if (!parsed) return String(value);
        return (parsed.calendarDate ? day : date).format(parsed.date);
      };
    }
  } catch {
    // Programmatic callers can supply options an Intl implementation does not support.
  }
  return String;
}
