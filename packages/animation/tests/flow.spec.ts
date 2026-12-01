// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/flow.js';
import input from '../browser-tests/fixtures/references/flow/two-yes-steps/spec.json';
import { sample } from './fixtures/stage-sample.js';

it.each([2, 4, 6])('S2 paints deterministic step ends with %i items', (count) => {
  const data = { ...input.data, yes: Array.from({ length: count }, () => 'Continue') };
  const scene = sample(definition, data, { dim: 0.72, minimumOpacity: 0.7 });
  expect(scene.starts).toEqual([0, 2.2, 4, 6.6]);
  const first = scene.render(2.199);
  expect(first.find('f')?.style.opacity).toBe('1');
  expect(first.find('tk')?.style.opacity).toBe('0');
  expect(first.find('y0') !== undefined).toBe(count > 2);
  const retry = scene.render(6.599);
  expect(retry.find('r')?.style.opacity).toBe('0.7');
  expect(retry.find('tk')?.style.opacity).toBe('1');
  const end = scene.render(9.4);
  expect(end.find('tk')?.style.opacity).toBe('0');
  expect(end.find('f')?.children[0]?.style.fill).toContain('accent-soft');
  if (count === 2) expect(end.find('f')?.children[0]?.attributes.get('x')).toBe('496');
  const start = end.find('o')?.children[0]?.attributes;
  const correction = end.find('c')?.children[0]?.attributes;
  expect(Number(start?.get('y')) + Number(start?.get('height'))).toBe(202);
  expect(Number(start?.get('x')) + Number(start?.get('width')) / 2).toBe(80);
  expect(correction?.get('x')).toBe('182');
  expect(correction?.get('y')).toBe('268');
  expect(Number(correction?.get('y')) + Number(correction?.get('height')) / 2).toBe(290);
  expect(end.find('a4')?.children[0]?.attributes.get('d')).toBe('M238 221V268');
  expect(end.find('a5')?.children[0]?.attributes.get('d')).toBe('M182 290H80V202');
  expect(end.find('pn')?.attributes.get('d')).toBe('M174 177H238V290H80V177');
  const accepted = { 2: 'M174 177H556', 4: 'M174 177H620V62H570', 6: 'M174 177H620V62H378' };
  expect(end.find('py')?.attributes.get('d')).toBe(accepted[count as keyof typeof accepted]);

  const starts = [...scene.starts, scene.duration];
  for (const [index, time] of scene.starts.entries()) {
    const length = (starts[index + 1] ?? time) - time;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3 + 1e-8);
  }
  expect(scene.duration).toBeGreaterThanOrEqual(6);
  expect(scene.duration).toBeLessThanOrEqual(11);
});

it('S3 aggregates independent validation errors', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    type: input.type,
    data: { ...input.data, yes: [4], noLabel: '' },
    say: [],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ path }) => path)).toEqual([
    'data.yes',
    'data.yes[0]',
    'data.noLabel',
    'say',
  ]);
});
