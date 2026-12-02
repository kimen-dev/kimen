// @spec:266-scenes-quantities
import { expect, it } from 'vitest';

import { assertSceneDescriptor, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/relationship.js';
import example from './fixtures/quantities/relationship.json';
import { createStageSurface } from './fixtures/stage-surface.js';

it.each([2, 10])('S37 holds deterministic geometry for %i items', (count) => {
  const data =
    count === 2
      ? {
          ...example.data,
          points: [
            { x: 0, y: 1 },
            { x: 0, y: 0 },
          ],
          shift: 1,
        }
      : example.data;
  assertSceneDescriptor(definition.descriptor);
  const schedule = sceneSchedule(definition.descriptor, data);
  expect(schedule.duration).toBeGreaterThanOrEqual(6);
  expect(schedule.duration).toBeLessThanOrEqual(11);
  const starts = [...schedule.steps.map(([time]) => time), schedule.duration];
  for (const [index, time] of starts.slice(1).entries()) {
    const length = time - (starts[index] ?? 0);
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-9);
    expect(length).toBeLessThanOrEqual(3 + 1e-9);
  }
  const { svg, stage } = createStageSurface(definition, data);
  stage.render(4.5);
  const line = svg.find('tr')?.getAttribute('d');
  expect(line).toMatch(count === 2 ? /^M90 [^L]+L90 /u : /^M[^L]+L/u);
  stage.render(9.2);
  const last = svg.find(`p${String(count - 1)}`);
  expect(last?.style.opacity).toBe('1');
  const shift = Number(/translate\(0 ([^)]+)\)/u.exec(last?.getAttribute('transform') ?? '')?.[1]);
  expect(Number(last?.getAttribute('cy')) + shift).toBeGreaterThan(30);
  expect(Number(last?.getAttribute('cy')) + shift).toBeLessThan(315);
  expect(svg.find('o')?.style.fill).toBe('var(--_scene-accent)');
});

it('S38 rejects all independent field errors', () => {
  const input = {
    type: 'relationship',
    data: { ...example.data, points: [{ x: 2, y: 0 }], outlierPoint: { x: 1 } },
    say: ['Short'],
  };
  const result = validateScene(definition.descriptor, input);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.points'],
    ['maximum', 'data.points[0].x'],
    ['required', 'data.outlierPoint.y'],
    ['caption-count', 'say'],
  ]);
});

it.each([-1, 1])('S37 contains every dot before and after shift %i', (shift) => {
  const { svg, stage } = createStageSurface(definition, {
    ...example.data,
    points: [
      { x: 0, y: 1 },
      { x: 1, y: 0 },
    ],
    outlierPoint: { x: 0.5, y: 0 },
    shift,
  });
  for (const time of [2.59, 9.2]) {
    stage.render(time);
    for (const id of ['p0', 'p1', 'o']) {
      const dot = svg.find(id);
      const move = /translate\(0 ([^)]+)\)/u.exec(dot?.getAttribute('transform') ?? '');
      const y = Number(dot?.getAttribute('cy')) + Number(move?.[1] ?? 0);
      const r = Number(dot?.getAttribute('r'));
      expect(y - r, id).toBeGreaterThanOrEqual(36 - 1e-8);
      expect(y + r, id).toBeLessThanOrEqual(300 + 1e-8);
    }
  }
});

it.each([
  [0, 1],
  [1, 0],
])('S37 clips a steep trend through both observations %j', (first, last) => {
  const { svg, stage } = createStageSurface(definition, {
    ...example.data,
    points: [
      { x: 0.4, y: first },
      { x: 0.6, y: last },
    ],
    shift: 0,
  });
  stage.render(4.59);
  const [x0, y0, x1, y1] =
    svg
      .find('tr')
      ?.getAttribute('d')
      ?.match(/[\d.]+/gu)
      ?.map(Number) ?? [];
  if (x0 === undefined || y0 === undefined || x1 === undefined || y1 === undefined) {
    throw new Error('Expected two trend endpoints');
  }
  for (const id of ['p0', 'p1']) {
    const point = svg.find(id);
    const x = Number(point?.getAttribute('cx'));
    const y = Number(point?.getAttribute('cy'));
    expect(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0), id).toBeCloseTo(y);
  }
});
