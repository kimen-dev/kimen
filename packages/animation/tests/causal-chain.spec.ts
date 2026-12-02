// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/causal-chain.js';
import input from '../browser-tests/fixtures/references/causal-chain/four-causes/spec.json';
import { sample } from './fixtures/stage-sample.js';

it.each([2, 4, 6])('S20 paints deterministic step ends with %i items', (count) => {
  const data = {
    ...input.data,
    causes: Array.from({ length: count }, () => 'Cause'),
    links: Array.from({ length: count - 1 }, () => '−'),
    loop: 'B',
  };
  const scene = sample(definition, data);
  expect(scene.starts).toEqual([0, 2.2, 5, 7.4]);
  expect(scene.render(7.399).find('rt')?.style.opacity).toBe('0');
  const end = scene.render(10.4);
  expect(end.find('rt')?.style.opacity).toBe('1');
  expect(end.find('r')?.children[1]?.textContent).toBe('B');
  expect(end.find(`p${String(count - 2)}`)?.children[0]?.textContent).toBe('−');
  expect(end.find(`p${String(count - 1)}`)).toBeUndefined();
  const boxes = data.causes.map(
    (_, index) => end.find(`n${String(index)}`)?.children[0]?.attributes,
  );
  const center = (i: number) => Number(boxes[i]?.get('x')) + Number(boxes[i]?.get('width')) / 2;
  const target = center(count === 2 ? 0 : 1);
  const last = center(count - 1);
  const feedback = end.find('rt')?.children[0]?.attributes;
  const left = Number(feedback?.get('x'));
  const width = Number(feedback?.get('width'));
  expect(left + width / 2).toBeCloseTo((target + last) / 2);
  expect(left).toBeGreaterThan(target);
  expect(left + width).toBeLessThan(last);
  expect(end.find('l1')?.children[0]?.attributes.get('d')).toBe(
    `M${String(last)} 164V269H${String(left + width)}`,
  );
  expect(end.find('l2')?.children[0]?.attributes.get('d')).toBe(
    `M${String(left)} 269H${String(target)}V164`,
  );

  const starts = [...scene.starts, scene.duration];
  for (const [index, time] of scene.starts.entries()) {
    const length = (starts[index + 1] ?? time) - time;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3 + 1e-8);
  }
  expect(scene.duration).toBeGreaterThanOrEqual(6);
  expect(scene.duration).toBeLessThanOrEqual(11);
});

it('S21 aggregates independent validation errors', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    type: input.type,
    data: { ...input.data, causes: ['One'], links: ['?', '+'], loop: 'X' },
    say: [],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ path }) => path)).toEqual([
    'data.causes',
    'data.links[0]',
    'data.loop',
    'data.links',
    'say',
  ]);
});
