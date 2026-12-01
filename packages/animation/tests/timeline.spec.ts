// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/timeline.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.timeline;

it.each([min, card, max])('S16 derives held geometry for %j', (input) => {
  expect(validateScene(definition.descriptor, input).issues).toEqual([]);
  const data = input.data;
  const { part, stage } = paintScene(definition, data);
  expect(stage.steps).toHaveLength(input.say.length);
  const { steps, duration } = sceneSchedule(definition.descriptor, data);
  expect(duration).toBeGreaterThanOrEqual(6);
  expect(duration).toBeLessThanOrEqual(11);
  steps.forEach(([start], index) => {
    const length = (steps[index + 1]?.[0] ?? duration) - start;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3);
  });
  expect(new Set(sceneParts(definition.descriptor)).size).toBeGreaterThan(0);
  stage.render(1.999);
  expect(part('m0').style.opacity).toBe('0');
  expect(part('ph').getAttribute('transform')).toBe('translate(0 0)');
  stage.render(stage.duration);
  const x = (index: number) => Number(part(`m${String(index)}`).getAttribute('cx'));
  const last = data.events.length - 1;
  expect(x(last)).toBeLessThan(600);
  const years = data.events.map(({ year }) => Number(year));
  for (let index = 1; index < last; index++) {
    expect((x(index) - x(0)) / (x(last) - x(0))).toBeCloseTo(
      ((years[index] ?? 0) - (years[0] ?? 0)) / ((years[last] ?? 0) - (years[0] ?? 0)),
    );
  }
  expect(part(`event${String(last)}`).style.opacity).toBe('1');
  expect(part('era').style.opacity).toBe('1');
  expect(part('ph').getAttribute('transform')).not.toBe('translate(0 0)');
  if (data.events.length === 5) expect(x(4)).toBeCloseTo(557.6923);
});

it('S17 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['year', 'data.ticks[1]'],
    ['event-order', 'data.events[1].year'],
    ['caption-count', 'say'],
  ]);
});
