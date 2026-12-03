import { expect, it } from 'vitest';

import { generatedListItemHref, listItemHasConflict } from './list-item-policy';
import { listItemLabel, listItemOptionValue, normalizeListItemText } from './list-item-text';

it('lets options, authored links and embedded controls own activation', () => {
  expect(generatedListItemHref(false, false, false, ' /logs ')).toBe('/logs');
  expect(generatedListItemHref(true, false, false, '/logs')).toBeUndefined();
  expect(generatedListItemHref(false, true, false, '/logs')).toBeUndefined();
  expect(generatedListItemHref(false, false, true, '/logs')).toBeUndefined();
  expect(listItemHasConflict(false, false, undefined, 1, true)).toBe(false);
  expect(listItemHasConflict(false, false, '/logs', 1, true)).toBe(true);
  expect(listItemHasConflict(true, false, '/logs', 0, false)).toBe(true);
});

it('normalizes portable slot text and preserves an explicitly supplied option value', () => {
  expect(normalizeListItemText(' North\n  Europe ')).toBe('North Europe');
  expect(listItemLabel('', 'Details')).toBe('Details');
  expect(listItemOptionValue('', 'North')).toBe('');
  expect(listItemOptionValue(undefined, 'North')).toBe('North');
});
