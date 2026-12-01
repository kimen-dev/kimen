// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-token-stream.js';
import { example } from '../src/components/ki-scene-token-stream/gallery.js';
import { definition } from '../src/scenes/token-stream.js';
import { mountCodeAi, part, runCodeAiSceneTests, separates } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].flatMap((firstCount) =>
    [2, 6].map((secondCount) => {
      const first = repeated(firstCount).map((token) => ({ token, p: '15%' }));
      const second = repeated(secondCount).map((token) => ({ token, p: '15%' }));
      return {
        ...example.data,
        prompt: repeated(1)[0] ?? '',
        first,
        second,
        picked: [first[0]?.token ?? '', second.at(-1)?.token ?? ''],
      };
    }),
  ),
  checkFrame(frame, data, step) {
    const basic = data.prompt.length < 30;
    const phrase = [frame.text('pr', basic ? data.prompt : undefined)];
    if (step >= 2) phrase.push(frame.text('w1', basic ? data.picked[0] : undefined));
    else frame.hidden('w1');
    if (step === 3) phrase.push(frame.text('w2', basic ? data.picked[1] : undefined));
    else frame.hidden('w2');
    separates(phrase);
    const inactive = step === 3 ? data.first : data.second;
    const inactivePrefix = step === 3 ? 'a' : 'b';
    for (const [index] of inactive.entries()) {
      frame.hidden(`${inactivePrefix}b${String(index)}`);
      frame.hidden(`${inactivePrefix}v${String(index)}`);
    }
    const prefix = step === 3 ? 'b' : 'a';
    const list = step === 3 ? data.second : data.first;
    const picked = data.picked[step === 3 ? 1 : 0];
    const rows = list.flatMap(({ token, p }, index) => {
      const label = `${prefix}l${String(index)}`;
      const bar = `${prefix}b${String(index)}`;
      const value = `${prefix}v${String(index)}`;
      if (!step) {
        frame.hidden(bar);
        frame.hidden(value);
        return [];
      }
      const marks = [frame.box(bar), frame.text(value, p)];
      if (step >= 2 && token === picked) frame.hidden(label);
      else marks.push(frame.text(label));
      return marks;
    });
    separates(rows);
  },
  invalid: {
    ...example.data,
    picked: ['missing', '.'],
    first: repeated(7).map((token, i) => ({ token, p: i === 0 ? '105%' : '20%' })),
  },
  errors: [
    'data.first needs 2 to 6 items (got 7)',
    'data.first[0].p must be a percentage from 0% to 100%',
    'data.picked[0] must occur in the first candidate list',
    'data.first must total at most 100%',
  ],
  landmarks: ['pr', 'al0', 'w1', 'w2'],
  theme: ['ab0', 'ab1', 'mark'],
  titles: [
    'S25 plays every caption and completes its sequence',
    'S26 fits the minimum and maximum inputs at the held frames',
    'S27 clears invalid replacements and reports all issues',
    'S28 exposes the scene name, live captions, and held steps',
    'S29 advances with Space and keeps visible focus',
    'S30 changes only the overridden part',
  ],
});

it.each(['ltr', 'rtl'] as const)(
  'S25 keeps exact authored spacing with %s inline flow',
  async (direction) => {
    const parent = document.createElement('section');
    parent.dir = direction;
    document.body.append(parent);
    const scene = await mountCodeAi(
      {
        ...example,
        data: {
          ...example.data,
          prompt: 'un',
          picked: ['believable', '  !'],
          first: [
            { token: 'believable', p: '50%' },
            { token: ' ', p: '20%' },
          ],
          second: [
            { token: '  !', p: '50%' },
            { token: '.', p: '10%' },
          ],
        },
      },
      parent,
    );
    await scene.seek(8.6);
    const rows = ['pr', 'w1', 'w2'].map((id) => {
      const row = part(scene, id).querySelector('text');
      if (!row) throw new Error(`Missing fragment ${id}`);
      return row;
    });
    expect(rows.map((row) => row.textContent).join('')).toBe('unbelievable  !');
    for (const [index, row] of rows.entries()) {
      expect(getComputedStyle(row).whiteSpace).toBe('pre');
      const next = rows[index + 1];
      if (next)
        expect(Number(next.getAttribute('x')) - Number(row.getAttribute('x'))).toBeCloseTo(
          row.getComputedTextLength() * (direction === 'rtl' ? -1 : 1),
          0,
        );
    }
  },
);
