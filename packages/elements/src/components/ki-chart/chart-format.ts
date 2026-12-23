import { formatExactNumber } from '../../utils/format-exact-number';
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
  compact: boolean | 'precise' = false,
): (value: ChartValue, interval?: number) => string {
  try {
    if (channel.type === 'quantitative') {
      const options = channel.format;
      if (!compact && !options) {
        const exact = formatExactNumber(locale);
        return (value) => exact(Number(value));
      }
      const style = options?.style ?? (options?.currency ? 'currency' : 'decimal');
      if (compact === 'precise') {
        const exact = { ...options, style, maximumSignificantDigits: 17 } as const;
        const standard = new Intl.NumberFormat(locale, { ...exact, notation: 'standard' });
        const scientific = new Intl.NumberFormat(locale, { ...exact, notation: 'scientific' });
        return (value) => {
          const number = Number(value);
          const abs = Math.abs(number);
          return (abs >= 1e21 || (abs > 0 && abs < 1e-6) ? scientific : standard).format(number);
        };
      }
      const create = (interval = 1) => {
        const adjusted = interval * (style === 'percent' ? 100 : 1);
        const precision = Math.max(0, -Math.floor(Math.log10(adjusted)));
        const useCompact = compact && precision === 0 && options?.notation !== 'standard';
        return new Intl.NumberFormat(locale, {
          ...options,
          style,
          ...(compact && {
            notation: useCompact ? 'compact' : precision > 20 ? 'scientific' : 'standard',
            maximumFractionDigits: Math.max(
              options?.minimumFractionDigits ?? 0,
              options?.maximumFractionDigits ?? 1,
              precision > 20 ? 4 : precision,
            ),
          }),
        });
      };
      const fallback = create();
      let previous = 1;
      let formatter = fallback;
      return (value, interval = 1) => {
        if (interval > 0 && Number.isFinite(interval) && interval !== previous) {
          formatter = create(interval);
          previous = interval;
        }
        return formatter.format(Number(value));
      };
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

/** A size channel encodes finite, nonnegative numbers only. */
export function scatterSize(
  row: Readonly<Record<string, ChartValue>>,
  field: string,
): number | undefined {
  const value = Object.hasOwn(row, field) ? row[field] : undefined;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/**
 * A share in whole percentages that never rounds a part into nothing or into
 * everything: those read "<1%" and ">99%", in the locale's own notation.
 */
export function shareFormat(locale?: string): (share: number) => string {
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  return (share) => {
    const text = percent.format(share);
    if (share > 0 && text === percent.format(0)) return `<${percent.format(0.01)}`;
    if (share < 1 && text === percent.format(1)) return `>${percent.format(0.99)}`;
    return text;
  };
}
