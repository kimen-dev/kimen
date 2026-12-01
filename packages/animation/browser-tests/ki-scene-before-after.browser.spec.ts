// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-before-after.js';
import { expect } from 'vitest';

import { compareSuite, drawnPart, hiddenPart } from './compare-fixture.js';
import profile from './fixtures/references/before-after/two-states/profile.json';
import sample from './fixtures/references/before-after/two-states/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [
  {
    input: { ...sample, data: { before: long, after: long, subject: long } },
    duration: 7.8,
    count: 2,
  },
];
const invalid = {
  ...sample,
  data: { ...sample.data, subject: ' ', third: 'After again' },
  say: sample.say.slice(1),
};
const messages = [
  'data.third is not a field of before-after',
  'data.subject must not be blank',
  'say needs 3 lines, one per step (got 2)',
];

function assertButton(svg: SVGSVGElement, moved: boolean) {
  const label = drawnPart(svg, 'bt');
  const button = drawnPart(svg, 'btn');
  const glyphs = label.getBoundingClientRect();
  const shape = button.getBoundingClientRect();
  expect(glyphs.left).toBeGreaterThanOrEqual(shape.left);
  expect(glyphs.right).toBeLessThanOrEqual(shape.right);
  const labelMatrix = label.getCTM();
  const buttonMatrix = button.getCTM();
  if (!labelMatrix || !buttonMatrix) throw new Error('Missing button position');
  const labelX = new DOMPoint(Number(label.getAttribute('x')), 0).matrixTransform(labelMatrix).x;
  const center = Number(button.getAttribute('x')) + Number(button.getAttribute('width')) / 2;
  const buttonX = new DOMPoint(center, 0).matrixTransform(buttonMatrix).x;
  expect(labelX).toBeCloseTo(buttonX, 2);
  expect(glyphs.top).toBeGreaterThanOrEqual(shape.top);
  expect(glyphs.bottom).toBeLessThanOrEqual(shape.bottom);
  expect(button.getAttribute('x')).toBe('240');
  expect(button.getAttribute('y')).toBe(moved ? '82' : '286');
  expect(button.getAttribute('width')).toBe(moved ? '160' : '72');
  expect(button.getAttribute('height')).toBe(moved ? '40' : '28');
  expect(label.getAttribute('x')).toBe('276');
  expect(label.textContent).toBeTruthy();
  hiddenPart(svg, moved ? 'ta' : 'tb');
  drawnPart(svg, moved ? 'tb' : 'ta');
  return label;
}

compareSuite({
  define: defineCustomElement,
  name: 'Before and after',
  sample,
  times: profile.times,
  ids: {
    playback: 'S7',
    geometry: 'S8',
    invalid: 'S9',
    reduced: 'S10',
    keyboard: 'S11',
    part: 'S12',
  },
  edges,
  assertGeometry(svg) {
    assertButton(svg, true);
  },
  assertReduced(svg, step) {
    expect(assertButton(svg, step > 0).textContent).toBe(sample.data.subject);
  },
  countSelector: '[part="ta"] rect, [part="tb"] rect',
  invalid,
  messages,
  override: {
    part: 'ta',
    paint: 'fill',
    token: '--ki-scene-node-muted',
    first: '[part="ta"] rect',
    other: '[part="tb"] rect',
    step: 0,
  },
});
