// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/cycle.js';
import input from '../browser-tests/fixtures/references/cycle/four-stages/spec.json';
import { sample } from './fixtures/stage-sample.js';

it.each([2, 4, 6])('S8 paints deterministic step ends with %i items', (count) => {
  const data = { ...input.data, stages: Array.from({ length: count }, () => 'Stage') };
  const scene = sample(definition, data);
  expect(scene.starts).toEqual([0, 2.2, 5.2, 8.2]);
  expect(scene.render(2.199).find('mv')?.textContent).toBe('72%');
  expect(scene.render(5.199).find('mv')?.textContent).toBe('81%');
  const end = scene.render(10);
  expect(end.find('mv')?.textContent).toBe('87%');
  expect(end.find('lap')?.textContent).toBe('Lap 2');
  expect(end.find(`n${String(count - 1)}`)?.style.opacity).toBe('1');
  expect(end.find(`n${String(count)}`)).toBeUndefined();
  if (count === 4) expect(end.find('n1')?.children[0]?.attributes.get('x')).toBe('342');

  const starts = [...scene.starts, scene.duration];
  for (const [index, time] of scene.starts.entries()) {
    const length = (starts[index + 1] ?? time) - time;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3 + 1e-8);
  }
  expect(scene.duration).toBeGreaterThanOrEqual(6);
  expect(scene.duration).toBeLessThanOrEqual(11);
});

it('S9 aggregates independent validation errors', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    type: input.type,
    data: { ...input.data, stages: ['Only one'], value: 101, lap: 'Lap' },
    say: [],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ path }) => path)).toEqual([
    'data.stages',
    'data.value',
    'data.lap',
    'say',
  ]);
});
