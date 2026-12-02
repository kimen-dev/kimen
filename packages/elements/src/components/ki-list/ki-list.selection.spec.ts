import { expect, it } from 'vitest';

import {
  listSelectionValue,
  normalizeListSelection,
  preferredSingleRow,
  selectionValues,
} from './ki-list.selection';

it('selects an available row first, while preserving a disabled authored choice when necessary', () => {
  const disabled = { selected: true, disabled: true };
  const enabled = { selected: true, disabled: false };
  const available = (row: typeof disabled) => !row.disabled;
  expect(preferredSingleRow([disabled, enabled], undefined, available)).toBe(enabled);
  expect(preferredSingleRow([disabled, enabled], disabled, available)).toBe(disabled);
  expect(preferredSingleRow([disabled], undefined, available)).toBe(disabled);
});

it('normalizes selection mode and projects values in the supplied order', () => {
  expect(normalizeListSelection('other')).toBe('none');
  expect(listSelectionValue('single', [])).toBeNull();
  expect(listSelectionValue('multiple', ['south', 'north'])).toEqual(['south', 'north']);
  expect(selectionValues(null)).toEqual([]);
  expect(selectionValues('north')).toEqual(['north']);
});
