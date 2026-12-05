// @spec:005-ki-select
import { expect, it } from 'vitest';
import { ownedBlinkLanguage } from './select-blink-language.ts';

it('S33 reads inherited language only from the combobox value or its own text', () => {
  const unrelated = "++staticText name='All countries' language='en'";
  const nodes = [
    "rootWebArea language='es'",
    unrelated,
    "++comboBoxSelect name='País' value='All countries'",
    "++++genericContainer language='en'",
    "++++++staticText name='All countries'",
  ];
  expect(ownedBlinkLanguage(nodes, 'País', 'All countries')).toBe('en');

  const inherited = nodes.map((line) =>
    line.replace("genericContainer language='en'", 'genericContainer'),
  );
  expect(ownedBlinkLanguage(inherited, 'País', 'All countries')).toBe('es');
  expect(
    ownedBlinkLanguage(
      [...nodes.slice(0, 2), "++comboBoxSelect name='País'"],
      'País',
      'All countries',
    ),
  ).toBeUndefined();
  expect(
    ownedBlinkLanguage(
      ["comboBoxSelect name='País' value='All countries' language='en'"],
      'País',
      'All countries',
    ),
  ).toBe('en');
  expect(
    ownedBlinkLanguage(inherited, 'Unrelated text', 'All countries', 'region'),
  ).toBeUndefined();
  expect(
    ownedBlinkLanguage(
      [
        ...inherited,
        "++region name='Unrelated text' language='en'",
        "++++staticText name='All countries'",
      ],
      'Unrelated text',
      'All countries',
      'region',
    ),
  ).toBe('en');
});

it('S33 reads computed language from the named option, including inherited language', () => {
  const tree = [
    "+rootWebArea language='es'",
    '++listBox',
    "+++listBoxOption name='All countries'",
    "++++staticText name='All countries' language='en'",
    "+++listBoxOption name='Other' language='en'",
  ];
  expect(ownedBlinkLanguage(tree, 'All countries', 'All countries', 'listBoxOption')).toBe('es');
  tree[2] += " language='en'";
  expect(ownedBlinkLanguage(tree, 'All countries', 'All countries', 'listBoxOption')).toBe('en');
});
