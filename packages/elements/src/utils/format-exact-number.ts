/** Preserve the input number's precision without printing long runs of zeroes. */
export function formatExactNumber(locale: string | undefined): (value: number) => string {
  const options = { maximumSignificantDigits: 21 };
  const decimal = new Intl.NumberFormat(locale, options);
  const scientific = new Intl.NumberFormat(locale, { ...options, notation: 'scientific' });
  return (value) => {
    const magnitude = Math.abs(value);
    return (
      magnitude !== 0 && (magnitude < 1e-6 || magnitude >= 1e21) ? scientific : decimal
    ).format(value);
  };
}
