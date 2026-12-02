// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { example } from '../src/components/ki-scene-code-morph/gallery.js';
import { definition } from '../src/scenes/code-morph.js';
import { paintScene } from './stage-fixture.js';

it.each([2, 5, 6])('S2 fits and moves original and new fragments at count %i', (count) => {
  const tokens =
    count === 5
      ? example.data.tokens
      : Array.from({ length: count }, (_, i) => `const value${String(i)} = 5;`);
  const added = count === 5 ? example.data.added : tokens.map((token) => `// ${token}`);
  const { stage, part } = paintScene(definition, { ...example.data, tokens, added });
  stage.render(2.399);
  expect(part('ta').style['opacity']).toBe('1');
  expect(part('a').getAttribute('transform')).toBe('translate(0 0)');
  expect(part('n1').style['opacity']).toBe('0');
  stage.render(4.399);
  expect(part('tb').style['opacity']).toBe('1');
  expect(part('a').getAttribute('transform')).toBe(`translate(0 ${count === 5 ? '17' : '50'})`);
  stage.render(6.399);
  expect(part(`n${String(added.length)}`).style['opacity']).toBe('1');
  stage.render(8.6);
  expect(part('tb').children[0]?.style['fill']).toBe('var(--_scene-accent-soft)');
});

it('S2 keeps the moving number intact with a wider monospace face', () => {
  const { stage, part } = paintScene(definition, example.data, {
    // SVG can round a whole run differently from a single measured column.
    measureText: (text, size) => ({
      width: text === 'M' ? size * 0.65 : Math.ceil(text.length * size * 0.65),
      lineHeight: size * 1.1,
    }),
  });
  for (const time of [2.399, 4.399, 6.399, 8.6]) {
    stage.render(time);
    expect(part('c').children.find((node) => node.localName === 'text')?.textContent).toBe('1.21');
  }
});

it('S2 reserves six distinct line boxes for the largest before-and-after grid', () => {
  const fragments = Array.from({ length: 6 }, (_, index) => `W${String(index)}${'W'.repeat(58)}`);
  const { stage, part } = paintScene(
    definition,
    { ...example.data, tokens: fragments, added: fragments },
    { measureText: (text, size) => ({ width: text.length * size * 0.6, lineHeight: size * 1.5 }) },
  );
  stage.render(6.399);
  const lines = ['n1', 'n3', 'n5', 'a', 'c', 'e'].map((id) => {
    const group = part(id);
    const text = group.children.find((child) => child.localName === 'text');
    const move = /^translate\(0 (.+)\)$/u.exec(group.getAttribute('transform') ?? '')?.[1];
    const y = Number(text?.getAttribute('y')) + Number(move);
    const size = Number(text?.getAttribute('font-size'));
    return [y - size * 1.15, y + size * 0.35] as const;
  });
  const upper = [72, ...lines.map(([, bottom]) => bottom)];
  lines.forEach(([top, bottom], index) => {
    expect(top).toBeGreaterThan(upper[index] ?? 0);
    expect(bottom).toBeLessThan(248);
  });
});
