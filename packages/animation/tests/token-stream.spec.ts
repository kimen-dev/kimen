// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { example } from '../src/components/ki-scene-token-stream/gallery.js';
import { definition } from '../src/scenes/token-stream.js';
import { paintScene } from './stage-fixture.js';

it.each([2, 4, 6])('S26 measures %i candidate rows and moves the authored picks', (count) => {
  const first =
    count === 4
      ? example.data.first
      : [
          ...Array.from({ length: count - 1 }, (_, i) => ({ token: `word ${String(i)}`, p: '1%' })),
          { token: 'blue', p: '92%' },
        ];
  const second =
    count === 4
      ? example.data.second
      : first.map(({ token, p }) => ({ token: token === 'blue' ? '.' : token, p }));
  const { stage, part } = paintScene(definition, {
    ...example.data,
    picked: count === 4 ? [' blue', '.'] : ['blue', '.'],
    first,
    second,
  });
  stage.render(3.799);
  const picked = count === 4 ? '0' : String(count - 1);
  expect(Number(part(`ab${picked}`).getAttribute('width'))).toBeCloseTo(count === 4 ? 322.4 : 365);
  expect(part(`av${picked}`).textContent).toBe(first[Number(picked)]?.p);
  expect(part('w1').style['opacity']).toBe('0');
  stage.render(5.599);
  expect(part(`al${picked}`).style['opacity']).toBe('0');
  expect(part('w1').getAttribute('transform')).toBe('translate(0 0)');
  stage.render(8.6);
  expect(part(`av${picked}`).style['opacity']).toBe('0');
  expect(part('w2').style['opacity']).toBe('1');
  expect(part('w2').getAttribute('transform')).toBe('translate(0 0)');
});

it.each(['ltr', 'rtl'] as const)(
  'S25 appends authored fragments in %s without synthetic spaces',
  (direction) => {
    const { stage, part } = paintScene(
      definition,
      {
        ...example.data,
        prompt: 'un',
        picked: ['believable', '  !'],
        first: [
          { token: 'believable', p: '50%' },
          { token: ' ', p: '20%' },
        ],
        second: [
          { token: '  !', p: '50%' },
          { token: '.', p: '20%' },
        ],
      },
      {
        direction,
        measureText: (text) => ({ width: text.length * 10, lineHeight: 20 }),
      },
    );
    stage.render(8.6);
    const rows = ['pr', 'w1', 'w2'].map((id) =>
      part(id).children.find((row) => row.localName === 'text'),
    );
    expect(rows.map((row) => row?.textContent)).toEqual(['un', 'believable', '  !']);
    expect(rows.map((row) => Number(row?.getAttribute('x')))).toEqual(
      direction === 'ltr' ? [60, 80, 180] : [580, 560, 460],
    );
    expect(rows[2]?.style['whiteSpace']).toBe('pre');
    expect(part('al1').textContent).toBe('␣');
  },
);
