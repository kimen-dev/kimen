// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/checklist/four-items/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/checklist.js';
import { sampleStage } from './fixtures/frame-stage.js';

it.each([
  ['minimum', { ...input.data, items: input.data.items.slice(0, 2) }],
  ['authored', input.data],
  ['maximum', { ...input.data, items: Array<string>(6).fill('W'.repeat(60)) }],
] as const)('S38 samples the %s content at its authored beat ends', (_label, data) => {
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
  expect(part('h')?.style.opacity).toBe('1');
  const firstFrame = part('h')?.style.opacity;
  stage.render(stage.duration);
  expect(part('t0')?.style.opacity).toBe('1');
  expect(part('k' + String(data.items.length - 1))?.style.strokeDashoffset).toBe('0');
  stage.render(firstEnd - 0.001);
  expect(part('h')?.style.opacity).toBe(firstFrame);
});

it('S39 returns every independent error without a valid scene', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { ...input.data, items: [7, ...Array<string>(6).fill('Item')], extra: true },
    say: ['Only one cue'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code }) => code)).toEqual([
    'unknown-field',
    'list-length',
    'type',
    'caption-count',
  ]);
});
