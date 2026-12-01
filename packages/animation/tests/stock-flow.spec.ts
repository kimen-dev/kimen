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

it.each([
  ['ltr', 'Current amount of queued requests waiting for everyone: {n}'],
  ['rtl', 'عدد الطلبات الموجودة الآن في قائمة الانتظار الطويلة جدا {n}'],
] as const)('S30 keeps the level measurable with a long %s label', (direction, level) => {
  const { stage, svg } = renderStage(
    {
      schedule: (data) => sceneSchedule(definition.descriptor, data),
      build: (writer, data, timing) => {
        definition.build(writer, data, timing);
      },
    },
    { ...input.data, level },
    direction,
  );
  expect(
    validateScene(definition.descriptor, { ...input, data: { ...input.data, level } }).ok,
  ).toBe(true);
  for (const [time, amount] of [
    [2.399, 4],
    [5.199, 18],
    [8.2, 5],
  ] as const) {
    stage.render(time);
    const number = svg.querySelector('[part="q"]');
    expect(number?.textContent).toContain(String(amount));
    expect(number?.getAttribute('aria-label')).toBe(level.replace('{n}', String(amount)));
  }
});

it.each(['-', '−', '+'])('S31 rejects an integer with a spaced %s sign', (sign) => {
  expect(
    validateScene(definition.descriptor, {
      ...input,
      data: { ...input.data, outflow: `Out: ${sign} 6 a minute` },
    }),
  ).toMatchObject({ ok: false, issues: [{ code: 'stock-rate', path: 'data.outflow' }] });
});
