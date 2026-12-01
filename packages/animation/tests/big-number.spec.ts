// @spec:266-scenes-quantities
import { expect, it } from 'vitest';

import { assertSceneDescriptor, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/big-number.js';
import example from './fixtures/quantities/big-number.json';
import { createStageSurface } from './fixtures/stage-surface.js';

it.each([2, 3, 6])('S2 holds deterministic geometry for %i items', (count) => {
  const data = {
    ...example.data,
    factors: Array.from({ length: count }, (_, index) => String(index + 1)),
    operators: Array.from({ length: count - 1 }, () => '×'),
  };
  assertSceneDescriptor(definition.descriptor);
  const schedule = sceneSchedule(definition.descriptor, data);
  expect(schedule.duration).toBeGreaterThanOrEqual(6);
  expect(schedule.duration).toBeLessThanOrEqual(11);
  const starts = [...schedule.steps.map(([time]) => time), schedule.duration];
  for (const [index, time] of starts.slice(1).entries()) {
    const length = time - (starts[index] ?? 0);
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-9);
    expect(length).toBeLessThanOrEqual(3 + 1e-9);
  }
  const { svg, stage } = createStageSurface(definition, data);
  stage.render(3.9);
  expect(svg.find('n')?.textContent).toBe('86,400');
  stage.render(6.799);
  for (let index = 0; index < count; index += 1) {
    const rect = svg.find(`c${String(index)}`)?.children[0];
    const left = Number(rect?.getAttribute('x'));
    expect(left).toBeGreaterThan(0);
    expect(left + Number(rect?.getAttribute('width'))).toBeLessThan(640);
  }
  expect(svg.find(`x${String(count - 2)}`)?.style.opacity).toBe('1');
});

it('S3 rejects all independent field errors', () => {
  const input = {
    type: 'big-number',
    data: { ...example.data, factors: ['1'], value: '86,400' },
    say: ['Short'],
  };
  const result = validateScene(definition.descriptor, input);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['type', 'data.value'],
    ['list-length', 'data.factors'],
    ['operator-count', 'data.operators'],
    ['caption-count', 'say'],
  ]);
});
