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
