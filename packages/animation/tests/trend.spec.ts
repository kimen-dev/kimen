// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/trend.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.trend;

it.each([min, card, max])('S23 derives held geometry for %j', (input) => {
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
  stage.render(2.999);
  expect(part('ax').getAttribute('d')).toBe('M70 40V300H600');
  const expectedY = [210, 204, 198.75, 194.25, 187.5, 163.5, 139.5, 120, 103.5, 89.25, 77.25, 67.5];
  const coordinates = expectedY.map((y, index) => {
    const dot = part(`d${String(index)}`);
    const x = 80 + index * 42;
    expect(Number(dot.getAttribute('cx'))).toBe(x);
    expect(Number(dot.getAttribute('cy'))).toBe(y);
    expect(dot.style.opacity).toBe('1');
    return `${String(x)} ${String(y)}`;
  });
  expect(part('ln').getAttribute('d')).toBe(`M${coordinates.join('L')}`);
  expect(part('ln').style.strokeDashoffset).toBe('0');
  expect(part('ax').style.strokeDashoffset).toBe('0');
  expect(part('ln').style.stroke).toBe('var(--_scene-mark)');
  expect(part('d11').style.opacity).toBe('1');
  expect(part('co').style.opacity).toBe('0');
  expect(part('gap').style.strokeDashoffset).toBe('1');
  stage.render(4.999);
  expect(part('d4').style.fill).toBe('var(--_scene-accent)');
  expect(part('co-l').getAttribute('d')).toBe('M248 177.5V112');
  expect(part('co-l').style.strokeDashoffset).toBe('0');
  stage.render(6.999);
  expect(part('ref').getAttribute('d')).toBe('M248 187.5L542 148.125');
  expect(part('ref').style.strokeOpacity).toBe('1');
  stage.render(9.4);
  expect(part('d4').style.fill).toBe('var(--_scene-mark)');
  expect(part('gap').getAttribute('d')).toBe('M556 148.125V67.5');
  expect(part('gap').style.stroke).toBe('var(--_scene-accent)');
  expect(Array.from({ length: 12 }, (_, index) => part(`d${String(index)}`).style.opacity)).toEqual(
    Array(12).fill('1'),
  );
});

it('S24 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.series'],
    ['max-length', 'data.x'],
    ['caption-count', 'say'],
  ]);
});
