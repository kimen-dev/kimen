interface NumberFormatOptions {
  formatStyle?: 'decimal' | 'percent' | 'unit' | undefined;
  currency?: string | undefined;
  unit?: string | undefined;
  notation?: 'compact' | undefined;
  minimumFractionDigits?: number | undefined;
  maximumFractionDigits?: number | undefined;
}

/** Map the public options to Intl, including currency-driven style selection. */
export function numberFormatOptions({
  formatStyle,
  currency,
  unit,
  notation,
  minimumFractionDigits,
  maximumFractionDigits,
}: NumberFormatOptions): Intl.NumberFormatOptions {
  return {
    style: formatStyle ?? (currency === undefined ? 'decimal' : 'currency'),
    currency,
    unit,
    notation,
    minimumFractionDigits,
    maximumFractionDigits,
  };
}
