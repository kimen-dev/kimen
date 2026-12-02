// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/term/three-examples/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/term.js';
import { sampleStage } from './fixtures/frame-stage.js';

it.each([
  ['minimum', { ...input.data, examples: ['dog', 'cat'], points: ['dog', 'cat'] }],
  ['authored', input.data],
  [
    'maximum',
    {
      ...input.data,
      examples: Array<string>(6).fill('example'),
      points: Array<string>(6).fill('point'),
    },
  ],
] as const)('S8 samples the %s content at its authored beat ends', (_label, data) => {
  const { stage, part } = sampleStage(definition, data);
  expect(stage.duration).toBeGreaterThanOrEqual(6);
  expect(stage.duration).toBeLessThanOrEqual(11);
  const ends = [...stage.steps.slice(1).map(([time]) => time), stage.duration];
  stage.steps.forEach(([start], index) => {
    const length = (ends[index] ?? stage.duration) - start;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-9);
    expect(length).toBeLessThanOrEqual(3 + 1e-9);
  });
  const firstEnd = ends[0] ?? 0;
  stage.render(firstEnd - 0.001);
  expect(part('t')?.style.opacity).toBe('1');
  const firstFrame = part('t')?.style.opacity;
  stage.render(stage.duration);
  expect(part('pl0')?.style.opacity).toBe('1');
  expect(part('lk')?.style.strokeDashoffset).toBe('0');
  stage.render(firstEnd - 0.001);
  expect(part('t')?.style.opacity).toBe(firstFrame);
});

it('S9 returns every independent error without a valid scene', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { ...input.data, definition: ['A line'], points: ['dog', 'cat'] },
    say: ['Only one cue'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code }) => code)).toEqual([
    'list-length',
    'point-count',
    'caption-count',
  ]);
});

it('S8 reserves separate horizontal space for the last two point labels', () => {
  const { stage, part } = sampleStage(definition, {
    ...input.data,
    examples: Array<string>(6).fill('example'),
    points: Array<string>(6).fill('W'.repeat(60)),
  });
  stage.render(stage.duration);
  const left = part('pl4')?.children[0]?.getBBox();
  const right = part('pl5')?.children[0]?.getBBox();
  if (!left || !right) throw new Error('Missing final point labels');
  const rightEdge = right.x - right.width;
  expect(left.x + left.width).toBeLessThan(rightEdge);
});
