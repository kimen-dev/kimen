// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { renderStage } from './fixtures/render-stage.js';

import { definition } from '../src/scenes/network.js';
import input from '../browser-tests/fixtures/references/network/card/spec.json';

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

it('admits the authored network example with chronologically valid beats', () => {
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

it.each([2, 3, 4, 5, 6])('S9 lays out %i services and reveals signs in route order', (count) => {
  const data = { nodes: input.data.nodes.slice(0, count) };
  const { stage, svg } = scene(data);
  const node = (id: string) => svg.querySelector<SVGElement>(`[part="${id}"]`);
  stage.render(2.399);
  expect(svg.querySelectorAll('g[part] rect')).toHaveLength(count);
  expect(node('pa-failure')?.style.opacity).toBe('0');
  stage.render(6.599);
  expect(node('pa-failure')?.style.opacity).toBe('1');
  expect(node('g-failure')?.style.opacity).toBe('0');
  stage.render(stage.duration);
  expect(node('g-failure')?.style.opacity).toBe('1');
  expect(node('p-failure')?.style.opacity).toBe(count >= 3 ? '1' : undefined);
  for (const rect of svg.querySelectorAll('g[part] rect')) {
    const x = Number(rect.getAttribute('x'));
    expect(x).toBeGreaterThan(0);
    expect(x + Number(rect.getAttribute('width'))).toBeLessThan(640);
  }
  if (count === 6) expect(node('e3')?.getAttribute('d')).toBe('M330 282H400');
});

it('S10 reports invalid network data and narration together', () => {
  const result = validateScene(definition.descriptor, {
    type: 'network',
    data: { nodes: Array(7).fill(' ') },
    say: [],
  });
  expect(result.issues).toHaveLength(9);
});

it.each([2, 3, 4, 5, 6])(
  'S9 runs the particle path along every displayed route edge at %i nodes',
  (count) => {
    const { stage, svg } = scene({ nodes: input.data.nodes.slice(0, count) });
    stage.render(3.2);
    const path = (part: string) => svg.querySelector(`[part="${part}"]`)?.getAttribute('d') ?? '';
    const route = path('rq');
    for (const id of count === 2 ? ['direct'] : ['eg2', 'e3']) {
      const [x, y, endX, endY = y] = path(id).match(/\d+/gu) ?? [];
      if (!x || !y || !endX || !endY) throw new Error(`Incomplete shaft ${id}`);
      expect(route).toContain(`L${x} ${y}L${endX} ${endY}`);
    }
    expect(
      [...svg.querySelectorAll<SVGElement>('[part^="stream-"]')].some(
        (node) => Number(node.style.opacity) > 0,
      ),
    ).toBe(true);
  },
);

it('S9 backs every visible failure glyph where it can cross a connector', () => {
  const { stage, svg } = scene(input.data);
  stage.render(stage.duration);
  for (const id of ['g-failure', 'p-failure', 'pa-failure']) {
    const marker = svg.querySelector<SVGElement>(`[part="${id}"]`);
    const label = marker?.querySelector('text');
    expect(marker?.style.opacity).toBe('1');
    expect(label?.textContent).toBe('×');
    expect(label?.style.fill).toBe('var(--_scene-negative-text)');
    expect(label?.style.paintOrder).toBe('stroke');
    expect(label?.style.stroke).toBe('var(--_scene-surface)');
  }
});
