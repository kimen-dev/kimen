// @spec:005-ki-select
import { describe, expect, it } from 'vitest';
import {
  atkTextLanguages,
  selectPlatformLanguages,
} from '../browser-tests/chromium-select-accessibility';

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

describe('S33 native Select value ownership', () => {
  it('reads the ATK value range on the focused combo box', () => {
    const focused =
      "++[combo box] name='País' focused offset=0 language=es offset=5 language=en text='País All countries'";
    const unrelated = "++[text] offset=0 language=en text='All countries'";
    const unfocused = focused.replace('focused', 'focusable');
    const withoutValue = "++[combo box] name='País' focused offset=0 language=es text='País'";

    expect(
      selectPlatformLanguages([focused, unrelated], 'linux', 'value', 'País', 'All countries'),
    ).toEqual(['en']);
    expect(
      selectPlatformLanguages(
        [withoutValue, unfocused, unrelated],
        'linux',
        'value',
        'País',
        'All countries',
      ),
    ).toEqual([]);
  });

  it('requires AXValue on the focused Mac control even with identical static text', () => {
    const focused =
      "++AXComboBox AXTitle='País' AXFocused=1 AXValue='All countries' AXLanguage='es'";
    const owned = "++++AXStaticText AXValue='All countries' AXLanguage='en'";
    const unrelated = "++AXStaticText AXValue='All countries' AXLanguage='en'";
    const withoutValue = focused.replace("AXValue='All countries'", "AXValue=''");
    expect(
      selectPlatformLanguages([focused, owned, unrelated], 'mac', 'value', 'País', 'All countries'),
    ).toEqual(['en']);
    expect(
      selectPlatformLanguages(
        [withoutValue, owned, unrelated],
        'mac',
        'value',
        'País',
        'All countries',
      ),
    ).toEqual([]);
    expect(
      selectPlatformLanguages(
        [focused.replace('AXFocused=1', 'AXFocused=0'), owned],
        'mac',
        'value',
        'País',
        'All countries',
      ),
    ).toEqual([]);
  });

  it('includes the language reported on a focused AXPopUpButton value line', () => {
    const button =
      "++AXPopUpButton AXTitle='País' AXFocused=1 AXValue='All countries' AXLanguage='en'";
    expect(selectPlatformLanguages([button], 'mac', 'value', 'País', 'All countries')).toEqual([
      'en',
    ]);
  });

  it.each([
    {
      format: 'linux' as const,
      list: "++[list box] name='País'",
      option: "++++[list item] name='All countries' offset=0 language=es text='All countries'",
      unrelated: "++[text] offset=0 language=en text='All countries'",
    },
    {
      format: 'mac' as const,
      list: "++AXList AXDescription='País'",
      option: "++++AXStaticText AXValue='All countries' AXLanguage='es'",
      unrelated: "++AXStaticText AXValue='All countries' AXLanguage='en'",
    },
  ])(
    'reads an active option from its $format popup tree',
    ({ format, list, option, unrelated }) => {
      expect(
        selectPlatformLanguages(
          [list, option, unrelated],
          format,
          'option',
          'País',
          'All countries',
        ),
      ).toEqual(['es']);
    },
  );
});
