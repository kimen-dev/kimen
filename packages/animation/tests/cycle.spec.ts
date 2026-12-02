// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/cycle.js';
import input from '../browser-tests/fixtures/references/cycle/four-stages/spec.json';
import { sample } from './fixtures/stage-sample.js';
import { sampleStage } from './fixtures/stage-svg.js';

it.each([2, 4, 6])('S8 paints deterministic step ends with %i items', (count) => {
  const data = {
    ...input.data,
    stages: Array.from({ length: count }, (_, index) => `Stage ${String(index + 1)}`),
  };
  const scene = sample(definition, data);
  expect(scene.starts).toEqual([0, 2.2, 5.2, 8.2]);
  expect(scene.render(2.199).find('mv')?.textContent).toBe('72%');
  expect(scene.render(5.199).find('mv')?.textContent).toBe('81%');
  const end = scene.render(10);
  expect(end.find('mv')?.textContent).toBe('87%');
  expect(end.find('lap')?.textContent).toBe('Lap 2');
  expect(end.find(`n${String(count - 1)}`)?.style.opacity).toBe('1');
  expect(end.find(`n${String(count)}`)).toBeUndefined();
  const expectedCenters = {
    2: [
      [290, 78],
      [290, 286],
    ],
    4: [
      [290, 78],
      [394, 182],
      [290, 286],
      [186, 182],
    ],
    6: [
      [290, 58],
      [380, 120],
      [380, 244],
      [290, 306],
      [200, 244],
      [200, 120],
    ],
  };
  const centers = data.stages.map((label, index) => {
    const node = end.find(`n${String(index)}`);
    const [box, text] = node?.children ?? [];
    expect(text?.textContent).toBe(label);
    return [
      Number(box?.attributes.get('x')) + Number(box?.attributes.get('width')) / 2,
      Number(box?.attributes.get('y')) + Number(box?.attributes.get('height')) / 2,
    ];
  });
  expect(centers).toEqual(expectedCenters[count as keyof typeof expectedCenters]);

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

it('S8 preserves a fractional metric at the held final step', () => {
  const data = { ...input.data, value: 99.6 };
  expect(validateScene(definition.descriptor, { ...input, data }).ok).toBe(true);
  expect(sample(definition, data).render(10).find('mv')?.textContent).toBe('99.6%');
});

it('S8 retains the 48-unit metric with the player’s line-height allowance', () => {
  const { stage, svg } = sampleStage(definition, input.data, {
    measureText(text, size) {
      return { width: text.length * size * 0.5, lineHeight: size * 1.1 };
    },
  });
  stage.render(2.199);
  expect(svg.part('mv').getAttribute('font-size')).toBe('48');
});
