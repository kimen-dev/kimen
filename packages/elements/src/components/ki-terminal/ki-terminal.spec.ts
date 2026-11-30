import { expect, it } from 'vitest';
import { ansiLines } from './ansi';

it('maps foreground colors, carries them across lines and resets them', () => {
  expect(ansiLines(['\x1b[31mred', 'still red\x1b[39m plain'])).toEqual([
    [{ text: 'red', tone: 'red' }],
    [
      { text: 'still red', tone: 'red' },
      { text: ' plain', tone: undefined },
    ],
  ]);
});

it('preserves markup literally and removes terminal hyperlinks and unsupported colors', () => {
  expect(
    ansiLines(['\x1b]8;;https://example.test\x07<img>\x1b]8;;\x1b\\\x1b[38;2;31;0;0mtext']),
  ).toEqual([[{ text: '<img>text', tone: undefined }]]);
});
