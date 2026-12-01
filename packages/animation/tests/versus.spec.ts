// @spec:267-scenes-compare
import { expect, it } from 'vitest';

import sample from '../browser-tests/fixtures/references/versus/three-criteria/spec.json';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/versus.js';
import { testStage } from './fixtures/stage.js';

it.each([2, 3, 4, 5, 6])('S2 introduces %i aligned criteria on the count schedule', (count) => {
  const first = { criterion: 'Cost', left: '12 euros', right: '20 euros' };
  const data = { ...sample.data, rows: Array.from({ length: count }, () => first) };
  const schedule = sceneSchedule(definition.descriptor, data);
  expect(schedule.steps).toHaveLength(Math.min(6, count + 2));
  const lengths = schedule.steps.map(
    ([start], index) => (schedule.steps[index + 1]?.[0] ?? schedule.duration) - start,
  );
  expect(Math.min(...lengths)).toBeGreaterThanOrEqual(1.599);
  expect(Math.max(...lengths)).toBeLessThanOrEqual(3);
  const { stage, svg } = testStage(definition, data);
  stage.render((schedule.steps[1]?.[0] ?? 0) - 0.001);
  expect(svg.querySelector<SVGElement>('[part="l0"]')?.style.opacity).toBe('0');
  stage.render(stage.duration);
  const left = [...svg.querySelectorAll<SVGRectElement>('[part^="r"] rect')];
  expect(left).toHaveLength(count);
  expect(left.map((rect) => rect.getAttribute('x'))).toEqual(Array(count).fill('240'));
  expect(
    left.every(
      (rect) => Number(rect.getAttribute('y')) + Number(rect.getAttribute('height')) <= 360,
    ),
  ).toBe(true);
  if (count === 3) expect(left.map((rect) => rect.getAttribute('y'))).toEqual(['92', '162', '232']);
});

it('S3 reports invalid rows, a missing response, and missing narration', () => {
  const data = {
    ...sample.data,
    rows: Array.from({ length: 7 }, () => ({ criterion: 'Time', left: '12 seconds' })),
  };
  const { issues } = validateScene(definition.descriptor, { type: sample.type, data, say: [] });
  expect(issues.map(({ code }) => code)).toEqual([
    'list-length',
    ...Array.from({ length: 7 }, () => 'required'),
    'caption-count',
  ]);
});
