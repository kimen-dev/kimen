// @spec:005-ki-select
import { describe, expect, it } from 'vitest';
import { atkTextLanguages } from '../browser-tests/chromium-atk-text';

describe('S33 Chromium Linux text runs', () => {
  it('associates languages with ATK character offsets rather than the accessible name', () => {
    const tree = [
      "++++[combo box] name='País' offset=0 language=es offset=5 language=en text='País All countries'",
      "++++++[list item] name='All countries' offset=0 language=en text='All countries'",
    ];

    expect(atkTextLanguages(tree, 'País')).toEqual(['es']);
    expect(atkTextLanguages(tree, 'All countries')).toEqual(['en']);
  });

  it('reports absent platform language even if the option has an accessible name', () => {
    expect(atkTextLanguages(["++++[list item] name='All countries'"], 'All countries')).toEqual([]);
    expect(
      atkTextLanguages(
        ["++++[text] name='All countries' offset=0 language=en offset=4 text='All countries'"],
        'All countries',
      ),
    ).toEqual(['en', null]);
  });
});
