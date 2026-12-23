/** Format an elapsed duration in whole milliseconds, or in seconds to one decimal. */
export function formatToolCallDuration(
  duration: number | undefined,
  locale: string,
): string | undefined {
  if (duration === undefined || !Number.isFinite(duration) || duration < 0) return undefined;

  const milliseconds = Math.round(duration);
  const seconds = milliseconds >= 1000;
  const options: Intl.NumberFormatOptions = {
    style: 'unit',
    unit: seconds ? 'second' : 'millisecond',
    unitDisplay: 'short',
    maximumFractionDigits: seconds ? 1 : 0,
  };
  const value = seconds ? milliseconds / 1000 : milliseconds;
  try {
    return new Intl.NumberFormat(locale, options).format(value);
  } catch {
    return new Intl.NumberFormat('en', options).format(value);
  }
}
