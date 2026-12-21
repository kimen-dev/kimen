interface NumberCodec {
  display(value: number): string;
  edit(value: number): string;
  parse(text: string): number | undefined;
}

const decimalPattern = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/iu;
const directionMarks = /[\u061c\u200e\u200f\u2066-\u2069]/gu;
const digitsOnly = /^\d+$/u;

function removeGrouping(
  value: string,
  group: string,
  decimal: string,
  primary: number,
  secondary: number,
): string | undefined {
  const [mantissa = ''] = value.split(/[eE]/u, 1);
  const [integer = ''] = mantissa.split(decimal, 1);
  const suffix = value.slice(integer.length);
  const [leading = '', ...trailing] = integer.split(group);
  const firstDigits = leading.replace(/^[+-]/u, '');

  if (
    firstDigits.length > secondary ||
    !digitsOnly.test(firstDigits) ||
    suffix.includes(group) ||
    !trailing.every((digits, index) => {
      const width = index === trailing.length - 1 ? primary : secondary;
      return digits.length === width && digitsOnly.test(digits);
    })
  ) {
    return undefined;
  }

  return `${leading}${trailing.join('')}${suffix}`;
}

/** Decompose a decimal string without first rounding it to a JS number. */
function decimalParts(text: string) {
  const match = decimalPattern.exec(text);
  if (!match) return undefined;
  const [, sign = '', integer = '', fraction = '', exponent = '0'] = match;
  const digits = `${integer}${fraction}`;
  return digits ? { sign, digits, power: Number(exponent) - fraction.length } : undefined;
}

function decimalString(sign: string, digits: string, power: number): string {
  const significant = digits.replace(/^0+/u, '') || '0';
  if (significant === '0') return `${sign}0`;
  const point = significant.length + power;
  if (point < -5 || point > 21) return `${sign}${significant}e${String(power)}`;
  if (point <= 0) return `${sign}0.${'0'.repeat(-point)}${significant}`;
  if (point >= significant.length) return `${sign}${significant}${'0'.repeat(power)}`;
  return `${sign}${significant.slice(0, point)}.${significant.slice(point)}`;
}

export function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function readNumberAttribute(value: string | null): number | undefined {
  const text = value?.trim() ?? '';
  return decimalParts(text) ? finiteNumber(Number(text)) : undefined;
}

export function readNumberFormat(source: string | null): Intl.NumberFormatOptions | undefined {
  if (!source) return undefined;
  try {
    const options: unknown = JSON.parse(source);
    if (options && typeof options === 'object' && !Array.isArray(options)) {
      return options;
    }
  } catch {
    // Malformed attribute text leaves the default number display in place.
  }
  return undefined;
}

type NumberFormatter = Omit<Intl.NumberFormat, 'format'> & {
  // Intl.NumberFormat exposes format as a bound accessor.
  readonly format: Intl.NumberFormat['format'];
};

function formatter(
  locale?: string,
  options?: Intl.NumberFormatOptions,
): NumberFormatter | undefined {
  try {
    return new Intl.NumberFormat(locale, options);
  } catch {
    return undefined;
  }
}

function asciiDigits(text: string, digits: readonly string[]): string {
  return digits.reduce((value, digit, index) => value.replaceAll(digit, String(index)), text);
}

/** Some native Intl implementations expose format() but lack formatToParts(). */
function decimalSymbols(symbols: Intl.NumberFormat, digits: readonly string[]) {
  const parts =
    typeof symbols.formatToParts === 'function' ? symbols.formatToParts(-1234567890.1) : undefined;
  if (parts) return parts;

  const normalized = (number: number) => asciiDigits(trimNumber(symbols.format(number)), digits);
  const minus = normalized(-1).replace('1', '') || '-';
  const decimal = normalized(1.1).replaceAll('1', '') || '.';
  const integer = normalized(1234567890);
  const group = /[^0-9]+/u.exec(integer)?.[0];
  return [
    { type: 'minusSign', value: minus },
    { type: 'decimal', value: decimal },
    ...(group
      ? [
          { type: 'group', value: group },
          ...integer.split(group).map((value) => ({ type: 'integer', value })),
        ]
      : [{ type: 'integer', value: integer }]),
  ];
}

function formatAffixes(
  formatted: NumberFormatter,
  sample: number,
  digits: readonly string[],
  minus: string,
): string[] {
  if (typeof formatted.formatToParts === 'function') {
    return formatted
      .formatToParts(sample)
      .filter(({ type }) => type === 'currency' || type === 'unit' || type === 'percentSign')
      .map(({ value }) => value);
  }
  // With the number's localized digits normalized, only the outer text can
  // be a currency, unit or percent affix. Leave grouping and decimal symbols
  // inside the numeric substring for the ordinary parser to validate.
  const text = asciiDigits(trimNumber(formatted.format(sample)), digits);
  const match = /^([^0-9]*).*?[0-9]([^0-9]*)$/u.exec(text);
  return match
    ? [match[1] ?? '', match[2] ?? '']
        .map((affix) => affix.replaceAll(minus, '').replace(/[()+]/gu, '').trim())
        .filter(Boolean)
    : [];
}

function localizedDecimal(symbols: Intl.NumberFormat) {
  let minus = '-';
  let decimal = '.';
  let group = '';
  let primary = 3;
  let secondary = 3;
  const digits = Array.from({ length: 10 }, (_, digit) => symbols.format(digit));
  for (const { type, value } of decimalSymbols(symbols, digits)) {
    if (type === 'minusSign') minus = value;
    if (type === 'decimal') decimal = value;
    if (type === 'group') group = value;
    if (type === 'integer') {
      secondary = primary;
      primary = Array.from(value).length;
    }
  }
  function localize(text: string): string {
    return text.replace(/[0-9.]/gu, (symbol) =>
      symbol === '.' ? decimal : (digits[Number(symbol)] ?? symbol),
    );
  }

  function parse(value: string, scale = 0): number | undefined {
    value = value.replaceAll(minus, '-');
    for (const [digit, localized] of digits.entries()) {
      value = value.replaceAll(localized, String(digit));
    }
    if (group) {
      if (!group.trim()) value = value.replace(/[ \u00a0\u202f]/gu, group);
      if (value.includes(group)) {
        value = removeGrouping(value, group, decimal, primary, secondary) ?? '';
      }
    }
    const parsed = decimalParts(value.replaceAll(decimal, '.'));
    if (!parsed) return undefined;
    return finiteNumber(Number(`${parsed.sign}${parsed.digits}e${String(parsed.power - scale)}`));
  }

  return [localize, parse, minus, digits] as const;
}

function trimNumber(text: string): string {
  return text.replace(directionMarks, '').trim();
}

/** Localized decimal drafts and ungrouped, full-precision edits for plain numeric fields. */
export function createDecimalCodec(): Pick<NumberCodec, 'edit' | 'parse'> {
  const [localize, parse] = localizedDecimal(new Intl.NumberFormat());
  return {
    edit: (value) => localize(String(value)),
    parse: (text) => parse(trimNumber(text)),
  };
}

export function createNumberCodec(
  locale?: string,
  options?: Intl.NumberFormatOptions,
): NumberCodec {
  const plain = formatter(locale) ?? new Intl.NumberFormat();
  const formatted = options ? formatter(plain.resolvedOptions().locale, options) : undefined;
  const settings = (formatted ?? plain).resolvedOptions();
  const [localize, parseLocalized, minus, digits] = localizedDecimal(
    new Intl.NumberFormat(settings.locale, { numberingSystem: settings.numberingSystem }),
  );
  const percent = settings.style === 'percent' ? 2 : 0;
  const affixes =
    formatted && (percent || settings.style === 'currency' || settings.style === 'unit')
      ? [1, -1, 1234.5, -1234.5].flatMap((sample) =>
          formatAffixes(formatted, sample, digits, minus),
        )
      : [];

  function edit(value: number): string {
    const text = String(value);
    const parsed = percent ? decimalParts(text) : undefined;
    return localize(
      parsed ? decimalString(parsed.sign, parsed.digits, parsed.power + percent) : text,
    );
  }

  function parse(text: string): number | undefined {
    let value = trimNumber(text);
    const accounting =
      settings.currencySign === 'accounting' && value.startsWith('(') && value.endsWith(')');
    if (accounting) value = value.slice(1, -1).trim();
    const signLength = value.startsWith(minus) || value.startsWith('+') ? 1 : 0;
    for (const affix of affixes) {
      if (value.startsWith(affix, signLength)) {
        value = value.slice(0, signLength) + value.slice(signLength + affix.length).trimStart();
        break;
      }
      if (value.endsWith(affix)) {
        value = value.slice(0, -affix.length).trimEnd();
        break;
      }
    }
    return parseLocalized(accounting ? `-${value}` : value, percent);
  }

  return { display: formatted?.format ?? edit, edit, parse };
}

export function numberBounds(
  minimum: unknown,
  maximum: unknown,
): [number | undefined, number | undefined] {
  const min = finiteNumber(minimum);
  const max = finiteNumber(maximum);
  return [min, max !== undefined && min !== undefined && max < min ? undefined : max];
}

export function clampNumber(value: number, min?: number, max?: number): number;
export function clampNumber(
  value: number | undefined,
  min?: number,
  max?: number,
): number | undefined;
export function clampNumber(
  value: number | undefined,
  min?: number,
  max?: number,
): number | undefined {
  return value === undefined ? value : Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value));
}

export function stepNumber(
  value: number | undefined,
  step: number,
  count: number,
  minimum?: number,
  maximum?: number,
): number {
  const [min, max] = numberBounds(minimum, maximum);
  const start = value ?? clampNumber(0, min, max);
  const current = decimalParts(String(start));
  const increment = decimalParts(String(Number.isFinite(step) && step > 0 ? step : 1));
  if (!current || !increment) return start;

  // Align base-10 scales before adding so consecutive steps don't accumulate
  // binary floating-point noise (for example 0.1 + 0.2).
  const power = Math.min(current.power, increment.power);
  const units = (parts: typeof current) =>
    BigInt(`${parts.sign}${parts.digits}`) * 10n ** BigInt(parts.power - power);
  const result = Number(
    `${String(units(current) + units(increment) * BigInt(count))}e${String(power)}`,
  );
  return finiteNumber(clampNumber(result, min, max)) ?? start;
}
