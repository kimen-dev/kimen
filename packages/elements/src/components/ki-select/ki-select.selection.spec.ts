import { expect, it } from 'vitest';
import { committableOption, optionValue, resolveSelection } from './ki-select.selection.js';

it('keeps an authored empty value distinct from a text fallback', () => {
  expect(optionValue('', 'Anywhere')).toBe('');
  expect(optionValue(undefined, ' Anywhere ')).toBe('Anywhere');
});

it('matches a declared value silently and rejects unavailable activation', () => {
  const options = [
    { label: 'Spain', value: 'es', disabled: false },
    { label: 'France', value: 'fr', disabled: true },
  ];
  expect(resolveSelection(options, 'fr')).toBe(options[1]);
  expect(resolveSelection(options, 'uk')).toBeNull();
  expect(committableOption(options, 0)).toBe(options[0]);
  expect(committableOption(options, 1)).toBeUndefined();
  expect(committableOption(options, 2)).toBeUndefined();
});
