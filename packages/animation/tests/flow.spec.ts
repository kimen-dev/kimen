// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/flow.js';
import input from '../browser-tests/fixtures/references/flow/two-yes-steps/spec.json';
import { sample } from './fixtures/stage-sample.js';

it.each([2, 4, 6])('S2 paints deterministic step ends with %i items', (count) => {
  const data = { ...input.data, yes: Array.from({ length: count }, () => 'Continue') };
  const scene = sample(definition, data);
  expect(scene.starts).toEqual([0, 2.2, 4, 6.6]);
  const first = scene.render(2.199);
  expect(first.find('f')?.style.opacity).toBe('1');
  expect(first.find('tk')?.style.opacity).toBe('0');
  expect(first.find('y0') !== undefined).toBe(count > 2);
  expect(scene.render(6.599).find('tk')?.style.opacity).toBe('1');
  const end = scene.render(9.4);
  expect(end.find('tk')?.style.opacity).toBe('0');
  expect(end.find('f')?.children[0]?.style.fill).toContain('accent-soft');
  if (count === 2) expect(end.find('f')?.children[0]?.attributes.get('x')).toBe('496');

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
