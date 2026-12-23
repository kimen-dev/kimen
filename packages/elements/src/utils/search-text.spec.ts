import { describe, expect, it } from 'vitest';
import { foldSearchText } from './search-text';

describe('foldSearchText', () => {
  it.each([
    ['Málaga', 'malaga'],
    ['CONFIGURACIÓN', 'configuracion'],
    ['Mu\u006E\u0303oz', 'munoz'],
    ['Straße', 'straße'],
  ])('folds case and Latin diacritics: %s', (text, folded) => {
    expect(foldSearchText(text)).toBe(folded);
  });

  it('gives composed and decomposed text the same form', () => {
    expect(foldSearchText('Ávila')).toBe(foldSearchText('A\u0301vila'));
  });

  it.each(['й', 'が', 'हिन्दी'])('keeps the marks other scripts distinguish: %s', (text) => {
    expect(foldSearchText(text)).toBe(text.normalize('NFC'));
  });
});
