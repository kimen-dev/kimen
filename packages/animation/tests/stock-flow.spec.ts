// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { renderStage } from './fixtures/render-stage.js';

import { definition } from '../src/scenes/stock-flow.js';
import input from '../browser-tests/fixtures/references/stock-flow/card/spec.json';

const scene = (data: Parameters<typeof definition.build>[1]) =>
  renderStage(
    {
      schedule: (value) => sceneSchedule(definition.descriptor, value),
      build: (writer, value, timing) => {
        definition.build(writer, value, timing);
      },
    },
    data,
  );

it('admits the authored stock-flow example with chronologically valid beats', () => {
  expect(validateScene(definition.descriptor, input).issues).toEqual([]);
  const schedule = sceneSchedule(definition.descriptor, input.data);
  expect(schedule.duration).toBeGreaterThanOrEqual(6);
  expect(schedule.duration).toBeLessThanOrEqual(11);
  schedule.steps.forEach(([start], index) => {
    const length = (schedule.steps[index + 1]?.[0] ?? schedule.duration) - start;
    expect(length).toBeGreaterThanOrEqual(1.6 - 0.00001);
    expect(length).toBeLessThanOrEqual(3 + 0.00001);
  });
});

it.each([
  [10, 6, 14, 4, 18, 5],
  [20, 12, 28, 8, 36, 10],
  [2, 0, 10, 1, 8, 0],
])(
  'S30 derives the rising and draining stock from rates %i/%i/%i',
  (inflow, outflow, after, start, peak, end) => {
    const data = {
      ...input.data,
      inflow: `In: ${String(inflow)} a minute`,
      outflow: `Out: ${String(outflow)} a minute`,
      outflowAfter: `Out: ${String(after)} a minute`,
    };
    const { stage, svg } = scene(data);
    const level = svg.querySelector('[part="q"]');
    const fill = svg.querySelector('[part="lvl"]');
    stage.render(2.399);
    expect(level?.textContent).toBe(`In queue: ${String(start)}`);
    const first = Number(fill?.getAttribute('height'));
    stage.render(5.199);
    expect(level?.textContent).toBe(`In queue: ${String(peak)}`);
    const top = Number(fill?.getAttribute('height'));
    expect(top).toBeGreaterThan(first);
    stage.render(stage.duration);
    expect(level?.textContent).toBe(`In queue: ${String(end)}`);
    expect(Number(fill?.getAttribute('height'))).toBeLessThan(top);
  },
);

it('S31 reports incompatible stock rates and a missing placeholder together', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: {
      ...input.data,
      outflow: 'Out: 15 an hour',
      outflowAfter: 'Out: 3 a minute',
      level: 'Queue',
    },
  });
  expect(result.issues.map(({ code }) => code)).toEqual(['template', 'rate-unit', 'stock-balance']);
});
