// @spec:266-scenes-quantities
import { expect, it } from 'vitest';

import { assertSceneDescriptor, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition, type ScaleLadderData } from '../src/scenes/scale-ladder.js';
import { createStageSurface } from './fixtures/stage-surface.js';

it.each([2, 5, 6])('S16 holds deterministic geometry for %i items', (count) => {
  const data = {
    rungs:
      count === 5
        ? [
            { size: '1 m', label: 'A person', illustration: 'person' },
            { size: '10 m', label: 'A house', illustration: 'house' },
            { size: '100 m', label: 'A football field', illustration: 'field' },
            { size: '1 km', label: 'A neighborhood', illustration: 'neighborhood' },
            { size: '10 km', label: 'A city', illustration: 'city' },
          ]
        : Array.from({ length: count }, (_, index) => ({
            size: String(10 ** index),
            label: 'Scale reference',
          })),
  } satisfies ScaleLadderData;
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
  expect(stage.steps).toHaveLength(count);
  stage.render(1.7);
  expect(svg.find('a0')?.style.opacity).toBe('1');
  const last = String(count - 1);
  stage.render(stage.duration);
  expect(svg.find('a0')?.style.opacity).toBe('0');
  expect(svg.find(`a${last}`)?.children[0]?.getAttribute('x')).toBe('28');
  expect(svg.find(`b${last}`)?.style.opacity).toBe('1');
  expect(svg.children[1]?.getAttribute('transform')).toContain(
    `scale(${String(10 ** -(count - 1))})`,
  );
});

it('S17 rejects all independent field errors', () => {
  const input = {
    type: 'scale-ladder',
    data: { rungs: [{ size: 2, label: 'Object', illustration: 'planet' }] },
    say: ['Short', 'Short', 'Short'],
  };
  const result = validateScene(definition.descriptor, input);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.rungs'],
    ['type', 'data.rungs[0].size'],
    ['enum', 'data.rungs[0].illustration'],
    ['caption-count', 'say'],
  ]);
});
