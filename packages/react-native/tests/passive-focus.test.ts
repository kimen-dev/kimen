import { expect, it } from '@jest/globals';
import {
  fieldPassiveFocus,
  graphicPassiveFocus,
  namedPassiveFocus,
  passiveAccessibility,
} from '../src/passive-focus.js';

it('keeps graphics, fields, passive rows and disabled controls out of Android hardware traversal', () => {
  expect(namedPassiveFocus('android')).toEqual({
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    importantForAccessibility: 'yes',
  });
  expect(passiveAccessibility('android')).toEqual({
    focusable: false,
    screenReaderFocusable: true,
    importantForAccessibility: 'yes',
  });
  expect(fieldPassiveFocus('android')).toEqual({
    accessible: false,
    focusable: false,
    importantForAccessibility: 'yes',
  });
  expect(graphicPassiveFocus('android', false)).toEqual({
    accessible: false,
    focusable: false,
    screenReaderFocusable: false,
    importantForAccessibility: 'no-hide-descendants',
  });
  expect(namedPassiveFocus('ios')).toEqual({ accessible: true, focusable: false });
  expect(passiveAccessibility('ios')).toEqual({ accessible: true, focusable: false });
  expect(fieldPassiveFocus('ios')).toEqual({
    accessible: true,
    focusable: false,
    importantForAccessibility: 'yes',
  });
  expect(passiveAccessibility('web')).toEqual({ accessible: false, focusable: false });
});
