/** Resolve an explicit language or let Intl choose its runtime default. */
export function canonicalFormatLocale(language: string | undefined): string | undefined {
  if (!language) return undefined;
  try {
    return Intl.getCanonicalLocales(language)[0];
  } catch {
    return undefined;
  }
}
