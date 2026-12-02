// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/analogy/three-pairs/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/analogy.js';
import { sampleStage } from './fixtures/frame-stage.js';

it.each([
  ['minimum', { ...input.data, pairs: input.data.pairs.slice(0, 2) }],
  ['authored', input.data],
  ['maximum', { ...input.data, pairs: [...input.data.pairs, ...input.data.pairs] }],
] as const)('S14 samples the %s content at its authored beat ends', (_label, data) => {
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
  expect(part('hl')?.style.opacity).toBe('1');
  const firstFrame = part('hl')?.style.opacity;
  stage.render(stage.duration);
  expect(part('c0')?.style.opacity).toBe('1');
  const connector = part('c' + String(data.pairs.length - 1));
  expect(connector?.style.strokeOpacity).toBe('1');
  expect(connector?.style.strokeDasharray).not.toBe('');
  stage.render(firstEnd - 0.001);
  expect(part('hl')?.style.opacity).toBe(firstFrame);
});

it('S15 returns every independent error without a valid scene', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    ...input,
    data: {
      ...input.data,
      pairs: Array.from({ length: 7 }, () => ({ concept: 1, everyday: 'Fridge' })),
      extra: true,
    },
    say: ['Only one cue'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code }) => code)).toEqual([
    'unknown-field',
    'list-length',
    ...Array<string>(7).fill('type'),
    'caption-count',
  ]);
});
