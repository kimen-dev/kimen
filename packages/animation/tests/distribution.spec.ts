// @spec:266-scenes-quantities
import { expect, it } from 'vitest';

import { assertSceneDescriptor, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/distribution.js';
import example from './fixtures/quantities/distribution.json';
import { createStageSurface } from './fixtures/stage-surface.js';

it.each([2, 30])('S30 holds deterministic geometry for %i items', (count) => {
  const data =
    count === 2
      ? { ...example.data, samples: [0, 1], binCount: 2, axis: ['0', '1'] }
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
  const first = svg.find('d0');
  const last = svg.find(`d${String(count - 1)}`);
  expect(first?.getAttribute('transform')).toContain(count === 2 ? '140 ' : '44 ');
  expect(last?.style.opacity).toBe('1');
  stage.render(9);
  expect(svg.find('co')?.style.opacity).toBe('1');
  expect(svg.find(`d${String(count)}`)).toBeUndefined();
});

it('S31 rejects all independent field errors', () => {
  const input = {
    type: 'distribution',
    data: { ...example.data, samples: [1.01], binCount: 9, axis: ['0'] },
    say: ['Short'],
  };
  const result = validateScene(definition.descriptor, input);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.axis'],
    ['maximum', 'data.binCount'],
    ['list-length', 'data.samples'],
    ['maximum', 'data.samples[0]'],
    ['caption-count', 'say'],
  ]);
});

it('S30 keeps the leader above the densest supported stack', () => {
  const samples = [1, ...Array<number>(29).fill(0.9)];
  const { svg, stage } = createStageSurface(definition, { ...example.data, binCount: 8, samples });
  stage.render(9);
  const dots = samples.map((_, index) => svg.find(`d${String(index)}`));
  const tops = dots.map(
    (dot) =>
      Number(dot?.getAttribute('cy')) -
      Number(dot?.getAttribute('r')) +
      Number(/translate\([^ ]+ ([^)]+)\)/u.exec(dot?.getAttribute('transform') ?? '')?.[1]),
  );
  expect(tops[0]).toBe(Math.min(...tops));
  const leader = svg
    .find('co-line')
    ?.getAttribute('d')
    ?.match(/^M\d+ ([\d.]+)V([\d.]+)$/u);
  expect(Number(leader?.[1])).toBeLessThan(Math.min(...tops));
  expect(Number(leader?.[2])).toBeLessThan(Number(leader?.[1]));
  expect(Number(svg.find('co')?.children[0]?.getAttribute('y'))).toBeLessThan(Number(leader?.[2]));
});
