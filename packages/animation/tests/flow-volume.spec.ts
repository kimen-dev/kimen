// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { renderStage } from './fixtures/render-stage.js';

import { definition } from '../src/scenes/flow-volume.js';
import input from '../browser-tests/fixtures/references/flow-volume/card/spec.json';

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

it('admits the authored flow-volume example with chronologically valid beats', () => {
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

it.each([2, 3, 6])('S23 uses proportional bands for the %i-source frame', (count) => {
  const data =
    count === 3
      ? input.data
      : {
          sources: Array.from({ length: count }, (_, i) => `Source ${String(i + 1)} 10`),
          outcomes: Array.from({ length: count }, (_, i) => `Outcome ${String(i + 1)} 10`),
          links: Array.from({ length: count }, () =>
            Array.from({ length: count }, (_, j) => (j === 0 ? 10 - (count - 1) : 1)),
          ),
        };
  if ('links' in data)
    data.links.forEach((row, i) => {
      row[0] = 1;
      row[i] = 10 - (count - 1);
    });
  expect(validateScene(definition.descriptor, { ...input, data }).issues).toEqual([]);
  const { stage, svg } = scene(data);
  const part = (id: string) => svg.querySelector<SVGElement>(`[part="${id}"]`);
  stage.render(1.999);
  expect(part('rt0')?.style.opacity).toBe('0');
  stage.render(stage.duration);
  expect(svg.querySelectorAll('rect[part^="l"]')).toHaveLength(count);
  const band = part('f0-0');
  expect(band?.style.strokeDashoffset).toBe('0');
  const first = Number(part('l0')?.getAttribute('height'));
  expect(first).toBeCloseTo(count === 3 ? 110 : 220 / count);
  if (count === 3) expect(band?.getAttribute('d')).toBe('M146 68.8C320 68.8 320 78.8 494 78.8');
});

it('S24 reports mismatched allocation along with bad amounts and narration', () => {
  const result = validateScene(definition.descriptor, {
    type: 'flow-volume',
    data: {
      sources: ['One 6', 'Two 4'],
      outcomes: ['Bad', 'Done 8'],
      links: [[0, 2]],
    },
    say: [],
  });
  expect(result.issues.map(({ code }) => code)).toEqual([
    'list-length',
    'flow-amount',
    'flow-rows',
    'flow-row-total',
    'caption-count',
  ]);
});
