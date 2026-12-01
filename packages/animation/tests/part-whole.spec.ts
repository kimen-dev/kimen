// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/part-whole.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples['part-whole'];

it.each([min, card, max])('S2 derives held geometry for %j', (input) => {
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
  const count = data.parts.length;
  stage.render(0);
  expect(part('w').style.opacity).toBe('0');
  stage.render(1.999);
  expect(part('w').getAttribute('width')).toBe('520');
  expect(part('tot').style.opacity).toBe('1');
  stage.render(4.399);
  expect(part('s0').getAttribute('transform')).not.toBe('translate(0 0)');
  stage.render(6.599);
  expect(part('n1').children.find((node) => node.localName === 'text')?.style.fill).toBe(
    'var(--_scene-accent-text)',
  );
  stage.render(stage.duration);
  const widths = data.parts.map((_, index) =>
    Number(part(`s${String(index)}`).getAttribute('width')),
  );
  expect(widths).toHaveLength(count);
  expect(widths.reduce((sum, width) => sum + width)).toBeCloseTo(520);
  expect(widths[0]).toBeCloseTo(Number.parseFloat(data.parts[0]?.share ?? '') * 5.2);
  expect(part('tot2').style.opacity).toBe('1');
});

it('S3 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['percentage', 'data.parts[0].share'],
    ['share-total', 'data.parts'],
    ['caption-count', 'say'],
  ]);
});
