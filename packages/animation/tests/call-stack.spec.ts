// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { example } from '../src/components/ki-scene-call-stack/gallery.js';
import { definition } from '../src/scenes/call-stack.js';
import { paintScene } from './stage-fixture.js';

it.each([2, 4, 6])('S14 pushes and unwinds a depth of %i', (count) => {
  const frames =
    count === 4
      ? example.data.frames
      : Array.from({ length: count }, (_, i) => `frame(${String(i)})`);
  const returns = count === 4 ? example.data.returns : frames.slice(1).reverse();
  const { stage, part } = paintScene(definition, { ...example.data, frames, returns });
  const top = String(count - 1);
  stage.render(4.199);
  expect(part(`f${top}`).style['opacity']).toBe('1');
  expect(Number(part(`f${top}`).children[0]?.getAttribute('y'))).toBeGreaterThanOrEqual(58);
  stage.render(5.15);
  expect(part(`k${top}`).style['opacity']).toBe('1');
  expect(part(`k${top}`).textContent).toBe(returns[0]);
  stage.render(5.999);
  expect(part(`f${top}`).style['opacity']).toBe('0');
  stage.render(9);
  expect(part('res').style['opacity']).toBe('1');
  expect(part('f0').style['opacity']).toBe('1');
  expect(part('f1').style['opacity']).toBe('0');
});

it('S15 reports code count, return count and narration count together', () => {
  const result = validateScene(definition.descriptor, {
    ...example,
    data: { ...example.data, code: ['root'], returns: ['1'] },
    say: [],
  });
  expect(result.issues.map(({ code }) => code)).toEqual([
    'list-length',
    'return-count',
    'caption-count',
  ]);
});
