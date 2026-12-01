// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/states.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.states;

it.each([min, card, max])('S37 derives held geometry for %j', (input) => {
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
  const active = () =>
    data.states.flatMap((_, index) =>
      part(`s${String(index)}`).children[0]?.style.fill === 'var(--_scene-accent-soft)'
        ? [index]
        : [],
    );
  stage.render((stage.steps[1]?.[0] ?? 2) - 0.001);
  expect(active()).toEqual([0]);
  for (const [time] of stage.steps.slice(1)) {
    stage.render(time - 0.001);
    expect(active()).toHaveLength(1);
  }
  stage.render(stage.duration);
  expect(active()).toEqual([data.states.length - 1]);
  expect(
    part(`a${String(data.events.length - 1)}`).children[0]?.getAttribute('marker-end'),
  ).toMatch(/^url\(#/u);
  const end = part(`s${String(data.states.length - 1)}`).children[0];
  expect(Number(end?.getAttribute('x')) + Number(end?.getAttribute('width'))).toBeLessThanOrEqual(
    613,
  );
  if (data.states.length === 4) expect(end?.getAttribute('x')).toBe('495');
});

it('S38 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.states'],
    ['event-count', 'data.events'],
    ['caption-count', 'say'],
  ]);
});
