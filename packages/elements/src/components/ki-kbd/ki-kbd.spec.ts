import { expect, it } from 'vitest';

import { parseShortcut, shortcutKeycap } from './shortcut';

it('accepts single keys, chords and a literal plus key', () => {
  expect(parseShortcut(' Mod + K ')).toEqual(['Mod', 'K']);
  expect(parseShortcut('Ctrl++')).toEqual(['Ctrl', '+']);
  expect(parseShortcut('⌘D')).toEqual(['⌘', 'D']);
  expect(parseShortcut('⌘+')).toEqual(['⌘', '+']);
  expect(parseShortcut('+')).toEqual(['+']);
  expect(parseShortcut('  ')).toEqual([]);
});

it('uses the default for a removed Stencil string attribute', () => {
  expect(parseShortcut(null)).toEqual([]);
});

it('S4: names the visible abbreviation prop for keys that are not Apple glyphs', () => {
  expect(shortcutKeycap('Mod', false)).toEqual(['Ctrl', 'controlLabel', 'controlKeyLabel']);
  expect(shortcutKeycap('Shift', false)).toEqual(['Shift', 'shiftLabel', 'shiftKeyLabel']);
  expect(shortcutKeycap('Alt', false)).toEqual(['Alt', 'altLabel', 'altKeyLabel']);
  expect(shortcutKeycap('Esc', true)).toEqual(['Esc', 'escapeLabel', 'escapeKeyLabel']);
  expect(shortcutKeycap('Shift', true)).toEqual(['⇧', 'shiftLabel']);
});
