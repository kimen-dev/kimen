// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/ladder/three-rungs/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/ladder.js';
import { sampleStage } from './fixtures/frame-stage.js';

it.each([
  ['minimum', { ...input.data, case: '1' }],
  ['authored', input.data],
  ['maximum', { ...input.data, rungs: Array<string>(3).fill('W'.repeat(60)) }],
] as const)('S32 samples the %s content at its authored beat ends', (_label, data) => {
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
  expect(part('onet')?.style.opacity).toBe('1');
  const firstFrame = part('onet')?.style.opacity;
  stage.render(stage.duration);
  expect(part('co')?.style.opacity).toBe('1');
  expect(part('co-line')?.children[0]?.style.strokeDashoffset).toBe('0');
  stage.render(firstEnd - 0.001);
  expect(part('onet')?.style.opacity).toBe(firstFrame);
});

it('S33 returns every independent error without a valid scene', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { ...input.data, rungs: ['Rule', 'Many cases'], rule: 4 },
    say: ['Only one cue'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code }) => code)).toEqual(['list-length', 'type', 'caption-count']);
});

it('S32 keeps the wide rule label clear of the exception bar', () => {
  const { stage, part } = sampleStage(definition, { ...input.data, rule: 'W'.repeat(60) });
  stage.render(6.599);
  // A truncated label leads with its full-text title.
  const rule = part('pt')
    ?.children.find((node) => node.localName === 'text')
    ?.getBBox();
  const bar = part('v14')?.getBBox();
  if (!rule || !bar) throw new Error('Missing rule or exception');
  expect(rule.x - rule.width).toBeGreaterThan(bar.x + bar.width);
});
