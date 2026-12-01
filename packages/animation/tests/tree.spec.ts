// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { renderStage } from './fixtures/render-stage.js';

import { definition } from '../src/scenes/tree.js';
import input from '../browser-tests/fixtures/references/tree/card/spec.json';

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

it('admits the authored tree example with chronologically valid beats', () => {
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

it.each([2, 3, 4, 5, 6, 7, 8, 9])(
  'S2 opens a %i-node tree without losing any node in the final frame',
  (count) => {
    const data = { nodes: input.data.nodes.slice(0, count) };
    const { stage, svg } = scene(data);
    stage.render(1.599);
    expect(svg.querySelector<SVGElement>('[part="html"]')?.style.opacity).toBe('1');
    expect(svg.querySelector<SVGElement>('[part="head"]')?.style.opacity).toBe('0');
    if (count >= 8) {
      stage.render(7.599);
      expect(svg.querySelector<SVGElement>('[part="head"]')?.style.opacity).toBe('0');
      expect(svg.querySelector('[part="article"] rect')?.getAttribute('x')).toBe(
        count === 8 ? '404' : '354',
      );
    }
    stage.render(stage.duration);
    const nodes = [...svg.querySelectorAll('g[part] rect')];
    expect(nodes).toHaveLength(count);
    for (const rect of nodes) {
      const x = Number(rect.getAttribute('x'));
      expect(x).toBeGreaterThan(0);
      expect(x + Number(rect.getAttribute('width'))).toBeLessThan(640);
      expect(rect.parentElement?.style.opacity).toBe('1');
    }
  },
);

it('S3 reports invalid tree data and narration together', () => {
  const result = validateScene(definition.descriptor, {
    type: 'tree',
    data: { nodes: [''] },
    say: [],
  });
  expect(result.issues.map(({ code }) => code)).toEqual(['list-length', 'blank', 'caption-count']);
});
