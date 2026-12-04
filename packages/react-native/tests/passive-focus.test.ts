import { expect, it } from '@jest/globals';
import { passiveFocus } from '../src/passive-focus.js';

it('keeps graphics, fields, passive rows and disabled controls out of Android hardware traversal', () => {
  expect(passiveFocus('android', 'named')).toEqual({
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    importantForAccessibility: 'yes',
  });
  expect(passiveFocus('android', 'row')).toEqual({
    focusable: false,
    screenReaderFocusable: true,
    importantForAccessibility: 'yes',
  });
  expect(passiveFocus('android', 'field')).toEqual({
    accessible: false,
    focusable: false,
    importantForAccessibility: 'yes',
  });
  expect(passiveFocus('android', 'hidden')).toEqual({
    accessible: false,
    focusable: false,
    screenReaderFocusable: false,
    importantForAccessibility: 'no-hide-descendants',
  });
  expect(passiveFocus('ios', 'named')).toEqual({ accessible: true, focusable: false });
  expect(passiveFocus('ios', 'row')).toEqual({ accessible: true, focusable: false });
  expect(passiveFocus('ios', 'field')).toEqual({
    accessible: true,
    focusable: false,
    importantForAccessibility: 'yes',
  });
  expect(passiveFocus('web', 'row')).toEqual({ accessible: false, focusable: false });
});
