import { describe, expect, it } from 'vitest';
import { labelMatcher, normalizedValues, offerCustom } from './ki-combobox.options';

describe('labelMatch', () => {
  it('finds matches case insensitively with indices into the original label', () => {
    expect(labelMatcher('AN', 'contains')('Juan Antón')).toEqual([2, 4]);
    expect(labelMatcher('AN', 'starts-with')('Ana Ruiz')).toEqual([0, 2]);
    expect(labelMatcher('AN', 'starts-with')('Juan Antón')).toBeNull();
  });

  it('treats punctuation in the query as literal text', () => {
    expect(labelMatcher('[.', 'contains')('A [. choice')).toEqual([2, 4]);
    expect(labelMatcher('[.', 'contains')('A choice')).toBeNull();
  });

  it('retains all options without emphasis for empty or server queries', () => {
    expect(labelMatcher('missing', 'none')('Ana Ruiz')).toEqual([0, 0]);
    expect(labelMatcher(' ', 'contains')('Ana Ruiz')).toEqual([0, 0]);
  });

  it('keeps highlight boundaries in UTF-16 coordinates when folding changes length', () => {
    expect(labelMatcher('ANA', 'contains')('İl Ana')).toEqual([3, 6]);
  });
});

describe('normalizedValues', () => {
  it('deduplicates arrays without changing order or trimming values', () => {
    expect(normalizedValues(['bug', 'search', 'bug', ' spaced '], true)).toEqual([
      'bug',
      'search',
      ' spaced ',
    ]);
  });

  it('decodes a multiple attribute without splitting values containing delimiters', () => {
    expect(normalizedValues('["a,b","x"]', true)).toEqual(['a,b', 'x']);
    expect(normalizedValues('a,b', true)).toEqual(['a,b']);
    expect(normalizedValues('["x"]', false)).toEqual(['["x"]']);
  });
});

it('offers trimmed custom text only when no known or selected value matches', () => {
  const options = [{ label: 'Ana Ruiz', value: 'ana' }];
  expect(offerCustom(' search ', options, [])).toBe('search');
  expect(offerCustom(' ANA ', options, [])).toBeNull();
  expect(offerCustom('ANA RUIZ', options, [])).toBeNull();
  expect(offerCustom('SEARCH', options, ['search'])).toBeNull();
  expect(offerCustom(' ', options, [])).toBeNull();
});

describe('accent-insensitive search', () => {
  const composed = 'Málaga';
  const decomposed = composed.normalize('NFD');

  it('finds a label whose accents the query omits, and the other way round', () => {
    expect(labelMatcher('malaga', 'contains')(composed)).toEqual([0, 6]);
    expect(labelMatcher('málaga', 'contains')('Malaga')).toEqual([0, 6]);
    expect(labelMatcher('MAL', 'starts-with')(composed)).toEqual([0, 3]);
  });

  it('keeps the highlight on the original text of a decomposed label', () => {
    expect(labelMatcher('malaga', 'contains')(decomposed)).toEqual([0, 7]);
    expect(labelMatcher('ma', 'contains')(decomposed)).toEqual([0, 3]);
    expect(labelMatcher('lag', 'contains')(decomposed)).toEqual([3, 6]);
  });

  it('keeps the highlight when lower-casing or folding changes the length', () => {
    expect(labelMatcher('il', 'contains')('İl Ana')).toEqual([0, 2]);
    expect(labelMatcher('ana', 'contains')('İl Ana')).toEqual([3, 6]);
    expect(labelMatcher('οδος', 'contains')('ΟΔΟΣ')).toEqual([0, 4]);
    expect(labelMatcher('οδός', 'contains')('ΟΔΌΣ')).toEqual([0, 4]);
  });

  it('keeps marks that tell the letters of other scripts apart', () => {
    expect(labelMatcher('и', 'contains')('й')).toBeNull();
  });

  it('offers a custom value that differs only by accent, never one that differs only in encoding', () => {
    const options = [{ label: decomposed, value: decomposed }];
    expect(offerCustom('Malaga', options, [])).toBe('Malaga');
    expect(offerCustom(composed, options, [])).toBeNull();
    expect(offerCustom(composed, [], [decomposed])).toBeNull();
  });
});
