import { expect, it } from 'vitest';

import { parseShortcut } from './shortcut';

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
