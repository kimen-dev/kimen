// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/waterfall.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.waterfall;

it.each([min, card, max])('S9 derives held geometry for %j', (input) => {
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
  stage.render(0.6);
  expect(part('b0').style.opacity).toBe('0.5');
  stage.render(1.799);
  expect(part('b0').style.opacity).toBe('1');
  expect(part('b1').style.opacity).toBe('0');
  stage.render(stage.duration);
  const first = part('b0');
  const change = part('b1');
  const last = part(`b${String(data.bars.length - 1)}`);
  expect(last.style.fill).toBe('var(--_scene-accent)');
  const n = (node: typeof first, key: string) => Number(node.getAttribute(key));
  expect(n(first, 'y') + n(first, 'height')).toBeCloseTo(
    data.bars.length === 3 ? n(last, 'y') : n(last, 'y') + n(last, 'height'),
  );
  if (data.bars.length === 3) {
    expect(change.style.fill).toBe('var(--_scene-negative)');
    expect(n(change, 'y')).toBeCloseTo(n(first, 'y'));
    expect(n(change, 'y') + n(change, 'height')).toBeCloseTo(n(last, 'y') + n(last, 'height'));
  } else {
    expect([n(first, 'x'), n(first, 'y'), n(change, 'y'), n(last, 'y')]).toEqual([40, 110, 50, 70]);
    expect(change.style.fill).toBe('var(--_scene-positive)');
  }
});

it('S10 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['signed-value', 'data.bars[1].value'],
    ['end-total', 'data.bars[2].value'],
    ['caption-count', 'say'],
  ]);
});
