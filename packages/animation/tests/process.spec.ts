// @spec:264-kimen-animation-foundation
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition, processLayout } from '../src/scenes/process.js';

it('S14 fits six nodes inside the stage and places the four-node layout at its authored coordinates', () => {
  expect(processLayout(4)).toMatchObject({ width: 124, starts: [28, 182, 336, 490] });
  const { width, starts, centers } = processLayout(6);
  expect(starts[0]).toBe(28);
  expect((starts.at(-1) ?? 0) + width).toBeCloseTo(614);
  expect(centers).toHaveLength(6);
  expect(
    sceneSchedule(definition.descriptor, { items: starts }).steps.map(([start]) => start),
  ).toEqual([0, 1.8, 3.3, 4.8, 6.3, 7.8, 9.3]);
});

it('S12 reports all four independent issues for an invalid Process', () => {
  const result = validateScene(definition.descriptor, {
    type: 'process',
    data: { color: 'red', items: [{ label: 7 }] },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.color'],
    ['list-length', 'data.items'],
    ['type', 'data.items[0].label'],
    ['caption-count', 'say'],
  ]);
});
