// @spec:276-animation-video-export
import { expect, it } from 'vitest';

import { readBuild } from '../src/animation/page/custom-commands.js';

const registration = { id: 'acme/checkout', dur: 2, steps: [[0, 'Choose.']] };
const box = { id: 'box', x: 80, y: 120, width: 160, height: 72, label: 'Choose' };

it('S7: decodes bounded primitive commands and checks their arguments', () => {
  const commands = [
    ['box', [box]],
    ['appear', [0, 'box', { duration: 0.3 }]],
  ];
  expect(readBuild(JSON.stringify({ registration, commands })).commands).toEqual(commands);
  expect(() =>
    readBuild(JSON.stringify({ registration, commands: [['box', [{ ...box, x: '80' }]]] })),
  ).toThrow(/box.*arguments/iu);
});

it.each(
  [
    [['createElement', ['text']]],
    [['box', [{ ...box, stroke: '#c00' }]]],
    [['box', [{ ...box, radius: 5 }]]],
    [['onHud', [[['onHud', [[]]]]]]],
    [['morph', [0, 'box', { rx: 5 }]]],
    Array.from({ length: 1025 }, () => ['box', [box]]),
  ].map((commands) => ({ commands })),
)('S8: rejects unauthorized or out-of-budget commands', ({ commands }) => {
  expect(() => readBuild(JSON.stringify({ registration, commands }))).toThrow();
});

it('S8: rejects large messages before decoding and excludes executable values', () => {
  expect(() => readBuild(' '.repeat(262_145))).toThrow(/command budget/iu);
  expect(() => readBuild({ registration, commands: [] })).toThrow(/command budget/iu);
});
