import { labelMatcher, offerCustom } from './ki-combobox.options.js';
import type { ComboboxFilter } from './ki-combobox.options.js';

interface ComboboxMatch {
  id: string;
  value: string;
  label: string;
  disabled?: boolean;
  match?: readonly [number, number];
}

export function comboboxChoices<T extends ComboboxMatch>(
  options: readonly T[],
  query: string,
  filter: ComboboxFilter,
  selected: readonly string[],
  addLabel: string | undefined,
  loading: boolean,
): (T | ComboboxMatch)[] {
  if (loading) return [];
  const matchLabel = labelMatcher(query, filter);
  const choices = options.flatMap((option) => {
    const match = matchLabel(option.label);
    return match === null ? [] : [{ ...option, match }];
  });
  const custom = addLabel === undefined ? null : offerCustom(query, options, selected);
  return custom === null
    ? choices
    : [
        ...choices,
        {
          id: 'custom',
          value: custom,
          label: addLabel?.replace('{text}', () => custom) ?? custom,
        },
      ];
}

export function chooseComboboxValue(
  selected: readonly string[],
  value: string,
  multiple: boolean,
): string[] {
  if (!multiple) return [value];
  return selected.includes(value)
    ? selected.filter((item) => item !== value)
    : [...selected, value];
}
