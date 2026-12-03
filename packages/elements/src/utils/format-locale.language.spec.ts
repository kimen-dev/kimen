import { expect, it } from 'vitest';
import { canonicalFormatLocale } from './format-locale.language';

it('canonicalizes a language and lets Intl use its default for missing or invalid tags', () => {
  expect(canonicalFormatLocale('es-es')).toBe('es-ES');
  expect(canonicalFormatLocale('')).toBeUndefined();
  expect(canonicalFormatLocale('en_US')).toBeUndefined();
});
