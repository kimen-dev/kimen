import { describe, expect, it } from 'vitest';
import { findFoldedRange, foldSearchText } from './search-text';

describe('foldSearchText', () => {
  it.each([
    ['Málaga', 'malaga'],
    ['CONFIGURACIÓN', 'configuracion'],
    ['Mu\u006E\u0303oz', 'munoz'],
    ['Straße', 'straße'],
    ['ΟΔΟΣ', 'οδοσ'],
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

describe('findFoldedRange', () => {
  it.each([
    ['Málaga', 'malaga', [0, 6]],
    ['Plan de acción', 'ACCION', [8, 14]],
    ['A\u0301vila', 'vil', [2, 5]],
    ['🙂 canción', 'cion', [6, 10]],
  ])('locates the match in the original text: %s', (text, query, range) => {
    expect(findFoldedRange(text, query)).toEqual(range);
  });

  it.each([
    ['Málaga', 'x'],
    ['Málaga', ''],
  ])('finds nothing in %s for "%s"', (text, query) => {
    expect(findFoldedRange(text, query)).toBeUndefined();
  });
});
