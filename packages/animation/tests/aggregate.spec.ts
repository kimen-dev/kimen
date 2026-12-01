// @spec:266-scenes-quantities
import { expect, it } from 'vitest';

import { assertSceneDescriptor, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/aggregate.js';
import example from './fixtures/quantities/aggregate.json';
import { createStageSurface } from './fixtures/stage-surface.js';

it.each([2, 8])('S23 holds deterministic geometry for %i items', (count) => {
  const data = {
    label: 'mean',
    result: 'Mean = {n}',
    values: count === 2 ? [-2, 5] : example.data.values,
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
  stage.render(7.5);
  const mean = count === 2 ? 1.5 : 5;
  for (let index = 0; index < count; index += 1) {
    const dot = svg.find(`d${String(index)}`);
    const match = /translate\(0 ([^)]+)\)/u.exec(dot?.getAttribute('transform') ?? '');
    const final = Number(dot?.getAttribute('cy')) + Number(match?.[1]);
    expect(final).toBeCloseTo(mean === 5 ? 160 : 300 - (mean + 2) * 28);
  }
  stage.render(9.6);
  expect(svg.find('big')?.textContent).toBe(`Mean = ${String(mean)}`);
});

it('S24 rejects all independent field errors', () => {
  const input = {
    type: 'aggregate',
    data: { ...example.data, values: ['5'], result: 'Mean' },
    say: ['Short'],
  };
  const result = validateScene(definition.descriptor, input);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['template', 'data.result'],
    ['list-length', 'data.values'],
    ['type', 'data.values[0]'],
    ['caption-count', 'say'],
  ]);
});

it.each([
  [1e16, 1, -1e16],
  [1, -1e16, 1e16],
  [-1e16, 1e16, 1],
])('S23 retains the small term in %j, %j, %j', (...values) => {
  const { stage, svg } = createStageSurface(definition, { ...example.data, values });
  stage.render(9.6);
  expect(svg.find('big')?.textContent).toBe('Mean = 0.333333333333');
});

it('S23 computes a finite mean when the unscaled sum overflows', () => {
  const { stage, svg } = createStageSurface(definition, {
    ...example.data,
    values: [Number.MAX_VALUE, Number.MAX_VALUE],
  });
  stage.render(9.6);
  expect(svg.find('big')?.textContent).toMatch(/^Mean = 1\.79769313486.*308$/u);
});

it('S23 preserves a small mean when the cancellation also needs overflow protection', () => {
  const max = Number.MAX_VALUE;
  const { stage, svg } = createStageSurface(definition, {
    ...example.data,
    values: [max, max, 1, -max, -max],
  });
  stage.render(9.6);
  expect(svg.find('big')?.textContent).toBe('Mean = 0.2');
});

it('S23 handles overflow at the rounded scaling boundary', () => {
  const value = Number.MAX_VALUE / 3;
  const { stage, svg } = createStageSurface(definition, {
    ...example.data,
    values: [value, value, value],
  });
  stage.render(9.6);
  expect(svg.find('big')?.textContent).toMatch(/^Mean = 5\.99231044954.*307$/u);
});

it('S23 preserves subnormal terms after opposite extremes cancel', () => {
  const tiny = 3 * Number.MIN_VALUE;
  const { stage, svg } = createStageSurface(definition, {
    ...example.data,
    values: [-Number.MAX_VALUE, tiny, tiny, tiny, Number.MAX_VALUE],
  });
  stage.render(9.6);
  expect(svg.find('big')?.textContent).toBe('Mean = 1E-323');
});
