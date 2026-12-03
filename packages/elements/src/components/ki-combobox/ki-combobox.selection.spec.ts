import { expect, it } from 'vitest';
import { chooseComboboxValue, comboboxChoices } from './ki-combobox.selection.js';

const options = [{ id: 'us', label: 'United States', value: 'us' }];

it('projects matches and a free choice using the authored label', () => {
  expect(comboboxChoices(options, 'states', 'contains', [], 'Add {text}', false)).toEqual([
    { ...options[0], match: [7, 13] },
    { id: 'custom', label: 'Add states', value: 'states' },
  ]);
  expect(comboboxChoices(options, 'us', 'starts-with', [], 'Add {text}', false)).toEqual([]);
  expect(comboboxChoices(options, 'states', 'contains', [], 'Add {text}', true)).toEqual([]);
});

it('replaces a single selection and toggles multiple selections', () => {
  expect(chooseComboboxValue(['us'], 'es', false)).toEqual(['es']);
  expect(chooseComboboxValue(['us'], 'es', true)).toEqual(['us', 'es']);
  expect(chooseComboboxValue(['us', 'es'], 'us', true)).toEqual(['es']);
});
