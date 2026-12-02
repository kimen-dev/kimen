// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-versus.js';
import { expect } from 'vitest';

import { compareSuite, drawnPart, hiddenPart } from './compare-fixture.js';
import profile from './fixtures/references/versus/three-criteria/profile.json';
import sample from './fixtures/references/versus/three-criteria/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const row = { left: long, right: long, criterion: long };
const edges = [2, 6].map((count) => ({
  input: {
    ...sample,
    data: { left: long, right: long, rows: Array.from({ length: count }, () => row) },
    say: Array.from({ length: count === 2 ? 4 : 6 }, () => 'Compare the options.'),
  },
  duration: count === 2 ? 8.6 : 11,
  count,
}));
const invalid = {
  ...sample,
  data: {
    ...sample.data,
    rows: [...sample.data.rows, row, row, row, { criterion: 'Time', left: '12 seconds' }],
  },
  say: [],
};
const messages = [
  'data.rows needs 2 to 6 items (got 7)',
  'data.rows[6].right is required',
  'say needs 6 lines, one per step (got 0)',
];

function rowAt(svg: SVGSVGElement, index: number) {
  const label = drawnPart(svg, `l${String(index)}`);
  const left = drawnPart(svg, `r${String(index)}`);
  const right = drawnPart(svg, `g${String(index)}`);
  expect(left.getAttribute('y')).toBe(right.getAttribute('y'));
  expect(left.getAttribute('x')).toBe(drawnPart(svg, 'hr').getAttribute('x'));
  expect(right.getAttribute('x')).toBe(drawnPart(svg, 'hg').getAttribute('x'));
  expect(label.getBBox().x + label.getBBox().width).toBeLessThan(left.getBBox().x);
  expect(left.getBBox().x + left.getBBox().width).toBeLessThan(right.getBBox().x);
  expect(label.getBBox().y).toBeGreaterThan(left.getBBox().y);
  expect(label.getBBox().y).toBeLessThan(left.getBBox().y + left.getBBox().height);
  return [label, left, right] as const;
}

compareSuite({
  define: defineCustomElement,
  name: 'Versus',
  sample,
  times: profile.times,
  ids: { playback: 'S1', geometry: 'S2', invalid: 'S3', reduced: 'S4', keyboard: 'S5', part: 'S6' },
  edges,
  assertGeometry(svg, count) {
    for (let index = 0; index < count; index += 1) rowAt(svg, index);
  },
  assertReduced(svg, step) {
    expect(drawnPart(svg, 'hr').parentElement?.textContent).toBe(sample.data.left);
    expect(drawnPart(svg, 'hg').parentElement?.textContent).toBe(sample.data.right);
    for (const [index, row] of sample.data.rows.entries()) {
      if (index >= step) {
        for (const side of ['l', 'r', 'g']) hiddenPart(svg, side + String(index));
        continue;
      }
      const [label, left, right] = rowAt(svg, index);
      expect([
        label.textContent,
        left.parentElement?.textContent,
        right.parentElement?.textContent,
      ]).toEqual([row.criterion, row.left, row.right]);
    }
  },
  countSelector: '[part^="r"] rect',
  invalid,
  messages,
  override: {
    part: 'hg',
    paint: 'fill',
    token: '--ki-scene-node-muted',
    first: '[part="hg"] rect',
    other: '[part="hr"] rect',
    step: 0,
  },
});
