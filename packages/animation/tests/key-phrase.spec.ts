// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/key-phrase/phrase/spec.json';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/key-phrase.js';
import { sampleStage } from './fixtures/frame-stage.js';

it.each([
  ['minimum', { ...input.data, phrase: 'A '.repeat(28) + 'word', keyword: 28 }],
  ['authored', input.data],
  ['maximum', { ...input.data, phrase: '一二三 四五六', keyword: 0 }],
] as const)('S2 samples the %s content at its authored beat ends', (_label, data) => {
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
  expect(part('ph')?.style.opacity).toBe('1');
  const firstFrame = part('ph')?.style.opacity;
  stage.render(stage.duration);
  expect(part('src')?.style.opacity).toBe('1');
  expect(part('ul')?.style.strokeDashoffset).toBe('0');
  stage.render(firstEnd - 0.001);
  expect(part('ph')?.style.opacity).toBe(firstFrame);
});

it('S3 returns every independent error without a valid scene', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { ...input.data, keyword: 12, extra: true },
    say: ['Only one cue'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code }) => code)).toEqual([
    'unknown-field',
    'keyword-index',
    'caption-count',
  ]);
});

it('S3 bounds catalog indices while validating the selected word in the scene locale', () => {
  const descriptor = definition.descriptor;
  expect(sceneSchema(descriptor).properties.data.properties['keyword']).toEqual({
    type: 'integer',
    minimum: 0,
    maximum: 59,
  });
  for (const [keyword, code] of [
    [-1, 'minimum'],
    [60, 'maximum'],
    [12, 'keyword-index'],
  ] as const) {
    const result = validateScene(descriptor, { ...input, data: { ...input.data, keyword } });
    expect(result.ok).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ path: 'data.keyword', code }));
  }
});

it('S4 paints the persistent underline before the source on the closing beat', () => {
  const { stage, partsInPaintOrder } = sampleStage(definition, input.data);
  stage.render(stage.duration);
  expect(partsInPaintOrder()).toEqual(['ph', 'ul', 'src']);
});
