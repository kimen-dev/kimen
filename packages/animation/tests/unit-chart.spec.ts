// @spec:266-scenes-quantities
import { expect, it } from 'vitest';

import { assertSceneDescriptor, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/unit-chart.js';
import example from './fixtures/quantities/unit-chart.json';
import { createStageSurface } from './fixtures/stage-surface.js';

it.each([2, 40])('S9 holds deterministic geometry for %i items', (count) => {
  const data = { ...example.data, total: count, markedCount: Math.max(1, count - 30) };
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
  stage.render(4);
  expect(svg.find('p0')?.style.fill).toBe('var(--_scene-accent)');
  const unmarked = svg.find(`p${String(count - 1)}`);
  expect(unmarked?.style.fill).toBe('var(--_scene-mark)');
  stage.render(6.7);
  expect(svg.find('p0')?.getAttribute('transform')).not.toBe('translate(0 0)');
  expect(svg.find('t2')?.style.opacity).toBe('1');
  expect(svg.find(`p${String(count)}`)).toBeUndefined();
});

it('S10 rejects all independent field errors', () => {
  const input = {
    type: 'unit-chart',
    data: { ...example.data, total: 2, markedCount: 3, marked: ' ' },
    say: ['Short'],
  };
  const result = validateScene(definition.descriptor, input);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['blank', 'data.marked'],
    ['marked-count', 'data.markedCount'],
    ['caption-count', 'say'],
  ]);
});

it.each([
  [2, 1],
  [40, 10],
  [40, 39],
])('S9 marks exactly %i units with a visible contour (%i selected)', (total, markedCount) => {
  const { svg, stage } = createStageSurface(definition, { ...example.data, total, markedCount });
  const marked = new Set(
    Array.from({ length: markedCount }, (_, index) => Math.floor((index * total) / markedCount)),
  );
  for (const [time, show] of [
    [2.19, false],
    [4.39, true],
    [6.79, false],
  ] as const) {
    stage.render(time);
    for (let index = 0; index < total; index += 1) {
      const ring = svg.find(`mark-ring-${String(index)}`);
      expect(ring?.style.strokeDashoffset === '0', String(index)).toBe(show && marked.has(index));
    }
  }
});
