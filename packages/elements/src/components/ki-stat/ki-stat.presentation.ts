// Plain or signed decimal notation, with an optional exponent: the strings
// that read as one number. Anything else is text the author wrote.
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/iu;

/** The number a reading stands for, or undefined when it is not one finite number. */
export function statNumber(value: number | string | undefined): number | undefined {
  const written = typeof value === 'string' ? value.trim() : undefined;
  const number = written === undefined ? value : DECIMAL.test(written) ? Number(written) : NaN;
  return Number.isFinite(number) ? (number as number) : undefined;
}

/**
 * Format Stat's visible reading and its spoken equivalent with the same
 * options. A string that is not one number is kept as written.
 */
export function formatStatNumber(
  value: number | string | undefined,
  locale?: string,
  unit?: string,
  options?: Intl.NumberFormatOptions,
  magnitude = false,
): string | undefined {
  const number = statNumber(value);
  const suffix = unit?.trim();
  const withSuffix = (text: string) => (suffix ? `${text} ${suffix}` : text);
  if (number === undefined) {
    const written = typeof value === 'string' ? value.trim() : '';
    return written ? withSuffix(written) : undefined;
  }

  // A plus sign the author wrote stays, unless the format decides about signs.
  const signed = typeof value === 'string' && value.trim().startsWith('+');
  const formatter = numberFormatter(
    validLocale(locale),
    signed ? { signDisplay: 'always', ...options } : options,
    magnitude,
  );
  const formatted = formatter.format(magnitude ? Math.abs(number) : number);
  return formatter.resolvedOptions().style === 'decimal' ? withSuffix(formatted) : formatted;
}

function validLocale(locale: string | undefined): string | undefined {
  try {
    return Intl.getCanonicalLocales(locale)[0];
  } catch {
    return undefined;
  }
}

function numberFormatter(
  locale: string | undefined,
  options: Intl.NumberFormatOptions | undefined,
  magnitude: boolean,
): Intl.NumberFormat {
  try {
    return new Intl.NumberFormat(
      locale,
      magnitude ? { ...options, signDisplay: 'never' } : options,
    );
  } catch {
    return new Intl.NumberFormat(locale);
  }
}

interface DeltaPresentation {
  icon: 'trending-up' | 'trending-down' | undefined;
  tone: 'neutral' | 'success' | 'danger';
}

export function deltaPresentation(delta: number, direction: string): DeltaPresentation {
  if (delta === 0) {
    return { icon: undefined, tone: 'neutral' };
  }

  const rising = delta > 0;
  const favorable = direction === 'lower-is-better' ? !rising : rising;
  return {
    icon: rising ? 'trending-up' : 'trending-down',
    tone: direction === 'neutral' ? 'neutral' : favorable ? 'success' : 'danger',
  };
}
