// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/exponential.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.exponential;

it.each([min, card, max])('S30 derives held geometry for %j', (input) => {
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
  for (const [time, day] of [
    [1.599, 0],
    [3.799, 2],
    [5.799, 4],
    [8.4, 6],
  ] as const) {
    stage.render(time);
    expect(part('nl').textContent).toBe(String(day + 1));
    expect(part('nr').textContent).toBe(String(2 ** day));
    expect(part('day').textContent).toBe(data.day.replace('{n}', String(day)));
    for (const [prefix, cells, shown, start] of [
      ['l', 7, day + 1, 92],
      ['r', 64, 2 ** day, 372],
    ] as const) {
      for (let index = 0; index < cells; index++) {
        const cell = part(`${prefix}${String(index)}`);
        expect(cell.style.opacity).toBe(index < shown ? '1' : '0');
        expect(Number(cell.getAttribute('x'))).toBe(start + (index % 8) * 22);
        expect(Number(cell.getAttribute('y'))).toBe(84 + Math.floor(index / 8) * 22);
      }
    }
  }
  expect(part('r63').getAttribute('x')).toBe('526');
  expect(part('r63').getAttribute('y')).toBe('238');
});

it('S31 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['type', 'data.linear'],
    ['template', 'data.day'],
    ['caption-count', 'say'],
  ]);
});
