import { calendarRelativeTime, clockRelativeTime, integerPluralRules } from './relative-time-data';

const calendarUnits: readonly Intl.RelativeTimeFormatUnit[] = [
  'second',
  'day',
  'week',
  'month',
  'year',
];

function localePatterns(locale: string, data: typeof clockRelativeTime) {
  const subtags = locale.split('-');
  const extension = subtags.findIndex((part) => part.length === 1);
  if (extension >= 0) subtags.length = extension;
  while (subtags.length) {
    const key = subtags.join('-');
    if (Object.hasOwn(data.indexes, key)) return data.entries[data.indexes[key] ?? -1];
    subtags.pop();
  }
  return undefined;
}

function categoryIndex(language: string, value: number, rule: string): number {
  // Cornish has an additional integer rule for exact multiples of 1,000.
  if (
    language === 'kw' &&
    value % 1_000 === 0 &&
    ((value % 100_000 > 0 && value % 100_000 <= 20_000) || value % 1_000_000 === 100_000)
  ) {
    return 2;
  }
  const index = value < 100 ? value : value % 1_000_000 === 0 ? 200 : 100 + (value % 100);
  return Number(rule[index]);
}

function formatRelativeUnit(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  numeric: 'auto' | 'always',
  data: typeof clockRelativeTime,
  unitIndex: number,
  locale: string | undefined,
): string | undefined {
  try {
    return new Intl.RelativeTimeFormat(locale, { numeric }).format(value, unit);
  } catch {
    // Older engines can lack the formatter or reject an otherwise valid call.
  }
  try {
    const number = new Intl.NumberFormat(locale);
    const resolvedLocale = number.resolvedOptions().locale;
    const localized = localePatterns(resolvedLocale, data);
    if (!localized || !Number.isInteger(value)) return undefined;
    const [rule, patterns] = localized;
    const entry = patterns[unitIndex];
    const categories = integerPluralRules[rule];
    if (!entry || !categories) return undefined;
    const [words, formats] = entry;
    const word = numeric === 'auto' ? words[value + 2] : undefined;
    if (word) return word;
    const amount = Math.abs(value);
    const category = categoryIndex(resolvedLocale.split('-')[0] ?? '', amount, categories);
    const template = formats[category]?.[value < 0 || Object.is(value, -0) ? 0 : 1];
    return template?.replaceAll('{0}', number.format(amount));
  } catch {
    return undefined;
  }
}

/** Timeline only bundles the two units in its relative window. */
export function formatTimelineRelative(
  value: number,
  unit: 'minute' | 'hour',
  numeric: 'auto' | 'always' = 'always',
  locale?: string,
): string | undefined {
  return formatRelativeUnit(
    value,
    unit,
    numeric,
    clockRelativeTime,
    unit === 'minute' ? 0 : 1,
    locale,
  );
}

/** Relative wording for the integer units used by the time views. */
export function formatRelative(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  numeric: 'auto' | 'always' = 'always',
  locale?: string,
): string | undefined {
  if (unit === 'minute' || unit === 'hour')
    return formatTimelineRelative(value, unit, numeric, locale);
  return formatRelativeUnit(
    value,
    unit,
    numeric,
    calendarRelativeTime,
    calendarUnits.indexOf(unit),
    locale,
  );
}
