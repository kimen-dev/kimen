import { expect, it } from 'vitest';

import type { SceneDefinition } from '../src/engine/stage.js';
import { definition as process } from '../src/scenes/process.js';
import { sample } from './fixtures/stage-sample.js';

const definition: SceneDefinition<null> = {
  descriptor: process.descriptor,
  build(stage) {
    stage.text({ id: 'label', x: 100, y: 80, size: 14, width: 120, height: 25, text: 'مرحبا' });
    stage.num({ id: 'value', x: 150, y: 120, size: 20, width: 60, value: 12345 });
    stage.num({ id: 'legacy', x: 100, y: 150, size: 16, value: 7, template: '{n} / {n}' });
    stage.count(2, 'value', 1234, { duration: 0 });
    stage.diamond({ id: 'decision', x: 80, y: 200, halfWidth: 40, halfHeight: 25 });
    stage.highlight(1, 'decision', { duration: 0 });
  },
};

it('fits at least one label row at a supported large RTL font scale', () => {
  const end = sample(definition, null, {
    fontScale: 2,
    direction: 'rtl',
    measureText: (text, size) => ({ width: (text.length * size) / 2, lineHeight: size * 1.1 }),
  }).render(0);
  expect(end.find('label')?.children[0]?.textContent).toBe('مرحبا');
  expect(
    Number(end.find('label')?.children[0]?.attributes.get('font-size')) * 1.1,
  ).toBeLessThanOrEqual(25);
});

it('fits the same held value with the current metrics regardless of seek history', () => {
  let widthFactor = 0.35;
  const scene = sample(definition, null, {
    measureText: (text, size) => ({ width: text.length * size * widthFactor, lineHeight: size }),
  });
  const held = scene.render(0).find('value');
  expect(held?.getComputedTextLength()).toBe(42);
  widthFactor = 1.2;
  scene.render(0);
  const direct = held?.attributes.get('font-size');
  expect(held?.getComputedTextLength()).toBeLessThanOrEqual(60);
  scene.render(2);
  scene.render(0);
  expect(held?.attributes.get('font-size')).toBe(direct);
});

it('fits a number whose letter spacing does not shrink with its glyphs', () => {
  const end = sample(definition, null, {
    measureText: (text, size) => ({ width: text.length * (size * 0.6 + 9), lineHeight: size }),
  }).render(0);
  const value = end.find('value');
  expect(value?.textContent).toBe('12,345');
  expect(value?.getComputedTextLength()).toBeLessThanOrEqual(60);
  expect(value?.getComputedTextLength()).toBeGreaterThan(59.9);
});

it('preserves inherited numeric weight and the original single template substitution', () => {
  const legacy = sample(definition, null).render(0).find('legacy');
  expect(legacy?.attributes.has('font-weight')).toBe(false);
  expect(legacy?.textContent).toBe('7 / {n}');
});

it('thickens the decision outline when the decision is highlighted', () => {
  const scene = sample(definition, null);
  const stroke = () => scene.render(2).find('decision')?.children[0]?.style.strokeWidth;
  expect(stroke()).toContain('1 * var(--_scene-stroke-emphasis)');
});
