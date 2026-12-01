// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { renderStage } from './fixtures/render-stage.js';

import { definition } from '../src/scenes/what-if.js';
import input from '../browser-tests/fixtures/references/what-if/card/spec.json';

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

it('admits the authored what-if example with chronologically valid beats', () => {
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
  [90, 80, 60, 80],
  [2, 1, 0, 1],
  [100, 99, 98, 99],
  [80.25, 80, 59.5, 80],
  [80.01, 80, 79.99, 80],
])('S16 marks limits and output widths for %f and %f', (first, threshold, second, intervention) => {
  const data = {
    ...input.data,
    outputs: [
      { label: 'Before', limit: `limit ${String(threshold)}%`, value: first },
      { label: 'After', limit: `limit ${String(intervention)}%`, value: second },
    ],
  };
  expect(validateScene(definition.descriptor, { ...input, data }).issues).toEqual([]);
  const { stage, svg } = scene(data);
  const part = (id: string) => svg.querySelector<SVGElement>(`[part="${id}"]`);
  stage.render(2.599);
  expect(Number(part('bar1')?.getAttribute('width'))).toBeCloseTo(
    (Math.round(first * 50) / 100) * 2.6,
    8,
  );
  stage.render(4.799);
  expect(Number(part('bar1')?.getAttribute('width'))).toBeCloseTo(first * 2.6);
  expect(part('kn')?.getAttribute('transform')).toBe('translate(120 0)');
  expect(
    svg.querySelector('[part="lim1"] path:last-child, path[part="lim1"]')?.getAttribute('d'),
  ).toBe(`M${String(340 + (260 * threshold) / 100)} 100V142`);
  expect(part('nv1')?.textContent).toBe(`${String(first)}%`);
  stage.render(stage.duration);
  expect(Number(part('bar2')?.getAttribute('width'))).toBeCloseTo(second * 2.6);
  expect(part('nv2')?.textContent).toBe(`${String(second)}%`);
});

it('S17 reports invalid limits, values, crossing and count', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: {
      ...input.data,
      ticks: ['×1'],
      outputs: [
        { label: 'Before', limit: '80%', value: 10 },
        { label: 'After', limit: '110%', value: 101 },
      ],
    },
  });
  expect(result.issues.map(({ code }) => code)).toEqual([
    'list-length',
    'maximum',
    'percent-crossing',
    'percent-limit',
  ]);
});

it('S17 rejects excess precision and spaced negative limits independently', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: {
      ...input.data,
      outputs: [
        { label: 'Before', limit: 'limit - 80%', value: 80.001 },
        { label: 'After', limit: 'limit − 80%', value: 79.999 },
      ],
    },
  });
  expect(result).toMatchObject({
    ok: false,
    issues: [
      { path: 'data.outputs[0].limit', code: 'percent-limit' },
      { path: 'data.outputs[0].value', code: 'percent-precision' },
      { path: 'data.outputs[1].limit', code: 'percent-limit' },
      { path: 'data.outputs[1].value', code: 'percent-precision' },
    ],
  });
});
