import {
  compactLocales,
  compactPercentLocales,
  compactPercentScales,
  compactScales,
} from '../../utils/compact-number-data';

function compactLocale(
  locale: string,
  locales: Readonly<Record<string, number>>,
): number | undefined {
  const language = locale.split('-')[0];
  const base = locale.split('-u-')[0];
  return (
    (base && Object.hasOwn(locales, base) ? locales[base] : undefined) ??
    (language && Object.hasOwn(locales, language) ? locales[language] : undefined)
  );
}

function decimalAt(value: number, shifts: number, maximum: number): [string, string] {
  const [mantissa = '', exponent] = Math.abs(value).toString().split('e');
  const [integer = '', remainder = ''] = mantissa.split('.');
  const digits = integer + remainder;
  const point = integer.length + (exponent === undefined ? 0 : Number(exponent)) + shifts;
  const first = Math.max(0, -point);
  const fraction = '0'.repeat(first) + digits.slice(Math.max(0, point));
  const prefix = point > 0 ? digits.slice(0, point).padEnd(point, '0') : '0';
  if (fraction.length <= maximum) return [prefix, fraction];
  const kept = fraction.slice(0, maximum);
  if (Number(fraction[maximum]) < 5) return [prefix, kept];
  const rounded = (BigInt(prefix + kept) + 1n).toString().padStart(maximum + 1, '0');
  return [rounded.slice(0, rounded.length - maximum), rounded.slice(rounded.length - maximum)];
}

function wideFraction(
  value: number,
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
) {
  const { minimumFractionDigits, maximumFractionDigits, ...style } = options;
  const base = new Intl.NumberFormat(locale, style);
  const defaults = base.resolvedOptions();
  const minimum =
    minimumFractionDigits ??
    Math.min(defaults.minimumFractionDigits ?? 0, maximumFractionDigits ?? 100);
  const maximum = maximumFractionDigits ?? Math.max(minimum, defaults.maximumFractionDigits ?? 3);
  if (minimum < 0 || maximum > 100 || minimum > maximum) return undefined;
  const percent = options.style === 'percent';
  const [integer, tail] = decimalAt(value, percent ? 2 : 0, maximum);
  const fraction = tail.replace(/0+$/u, '').padEnd(minimum, '0');
  const signed = Number(integer) * (value < 0 || Object.is(value, -0) ? -1 : 1);
  const sample = new Intl.NumberFormat(locale, {
    ...style,
    minimumFractionDigits: Number(fraction.length > 0),
    maximumFractionDigits: Number(fraction.length > 0),
  }).format(percent ? signed / 100 : signed);
  if (!fraction) return sample;
  const numerals = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(1.1);
  const one = numerals.format(1);
  const mark = decimal.slice(decimal.indexOf(one) + one.length, decimal.lastIndexOf(one));
  const zero = numerals.format(0);
  const at = sample.lastIndexOf(mark + zero);
  if (!mark || at < 0) return undefined;
  const start = at + mark.length;
  const localized = Array.from(fraction, (digit) => numerals.format(Number(digit))).join('');
  return sample.slice(0, start) + localized + sample.slice(start + zero.length);
}

function compactNumber(
  value: number,
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
) {
  const percent = options.style === 'percent';
  const magnitude = Math.abs(value) * (percent ? 100 : 1);
  const locales = new Intl.NumberFormat(locale).resolvedOptions().locale;
  const index = compactLocale(locales, percent ? compactPercentLocales : compactLocales);
  const scales =
    index === undefined ? undefined : (percent ? compactPercentScales : compactScales)[index];
  if (!scales) return undefined;
  const { minimumFractionDigits, maximumFractionDigits } = options;
  const style = {
    ...options,
    notation: undefined,
    minimumFractionDigits: undefined,
    maximumFractionDigits: undefined,
  };
  const baseline = new Intl.NumberFormat(locale, style).resolvedOptions();
  const precision = (amount: number) =>
    maximumFractionDigits ??
    (minimumFractionDigits === undefined
      ? amount === 0
        ? 0
        : Math.max(0, 1 - Math.floor(Math.log10(Math.abs(amount))))
      : Math.max(minimumFractionDigits, baseline.maximumFractionDigits ?? 3));
  const descending = [...scales].reverse();
  const candidate = descending.find(([power]) => magnitude >= 10 ** power);
  const shift = (candidate?.[0] ?? 0) + (percent ? -2 : 0);
  const scaled = value / 10 ** shift;
  const round = (amount: number) => {
    const [integer, fraction] = decimalAt(amount, 0, Math.min(100, precision(amount)));
    return Number(`${integer}.${fraction}`);
  };
  const rounded = Math.abs(round(scaled)) * 10 ** (candidate?.[0] ?? 0);
  const chosen = descending.find(([power]) => rounded >= 10 ** power) ?? candidate;
  const amount = value / 10 ** ((chosen?.[0] ?? 0) - (percent ? 2 : 0));
  const maximum = precision(amount);
  const minimum = minimumFractionDigits ?? 0;
  if (minimum < 0 || maximum > 100 || minimum > maximum) return undefined;
  const digits = {
    useGrouping: false,
    minimumFractionDigits: minimum,
    maximumFractionDigits: maximum,
  } as const;
  const render = (number: number, settings: Intl.NumberFormatOptions) =>
    maximum > 20
      ? wideFraction(number, locale, settings)
      : new Intl.NumberFormat(locale, settings).format(number);
  if (percent) {
    const [, pattern, one, negative] = chosen ?? scales[0] ?? [];
    const numeric = render(Math.abs(amount), digits);
    if (!numeric || !pattern) return undefined;
    if (amount < 0 || Object.is(amount, -0))
      return (negative ?? pattern).replaceAll('{0}', numeric);
    if (one && Math.abs(round(amount)) === 1 && minimum === 0) return one;
    return pattern.replaceAll('{0}', numeric);
  }
  const formatted = render(amount, {
    ...style,
    ...digits,
    // Compact's default grouping requires two digits before the first separator.
    useGrouping: !chosen && Math.abs(amount) >= 10_000,
  });
  if (!formatted || !chosen) return formatted;
  const numeric = render(Math.abs(amount), digits);
  if (!numeric) return undefined;
  const start = formatted.indexOf(numeric);
  if (start < 0) return undefined;
  const [, pattern, one] = chosen;
  const compact =
    one && Math.abs(round(amount)) === 1 && minimum === 0
      ? one
      : pattern.replaceAll('{0}', numeric);
  return formatted.slice(0, start) + compact + formatted.slice(start + numeric.length);
}

/** Format when the runtime rejects a supported option or silently drops compact notation. */
export function formatNumberWithFallback(
  value: number,
  options: Intl.NumberFormatOptions,
  locale?: string,
): string | undefined {
  const { notation, unit, ...standard } = options;
  let originalUnitReading: string | undefined;
  try {
    const formatter = new Intl.NumberFormat(locale, options);
    if (notation !== 'compact') return formatter.format(value);
    if (options.style === 'unit') originalUnitReading = formatter.format(value);
    const probe = options.style === 'percent' ? 123.456 : 12_345.6;
    if (
      formatter.format(probe) !== new Intl.NumberFormat(locale, { ...standard, unit }).format(probe)
    ) {
      const explicitPrecision =
        options.minimumFractionDigits !== undefined || options.maximumFractionDigits !== undefined;
      // Old Android can return a compact suffix but ignore fraction settings.
      const expected = explicitPrecision ? compactNumber(probe, locale, options) : undefined;
      if (expected === undefined || formatter.format(probe) === expected)
        return originalUnitReading ?? formatter.format(value);
    }
  } catch {
    // Older Hermes backends reject wide fractions and Android can reject a percent unit.
  }
  try {
    const percentUnit = options.style === 'unit' && unit === 'percent';
    const adjusted = percentUnit
      ? { ...options, style: 'percent' as const, unit: undefined }
      : options;
    const number = percentUnit ? value / 100 : value;
    if (notation === 'compact')
      return compactNumber(number, locale, adjusted) ?? originalUnitReading;
    if ((options.minimumFractionDigits ?? 0) > 20 || (options.maximumFractionDigits ?? 0) > 20) {
      return wideFraction(number, locale, adjusted);
    }
    if (percentUnit) return new Intl.NumberFormat(locale, adjusted).format(number);
  } catch {
    // Foundation can convert the unit before the compact digits can be composed.
    return originalUnitReading;
  }
  return undefined;
}
