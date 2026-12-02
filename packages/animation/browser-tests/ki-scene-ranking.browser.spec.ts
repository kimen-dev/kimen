// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-ranking.js';
import { expect } from 'vitest';

import { compareSuite, drawnPart } from './compare-fixture.js';
import profile from './fixtures/references/ranking/five-rows/profile.json';
import sample from './fixtures/references/ranking/five-rows/playback.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 5].map((count) => ({
  input: {
    ...sample,
    data: {
      ...sample.data,
      rows: Array.from({ length: count }, (_, index) => `${String(index)} ${long.slice(0, 56)}`),
      values: {
        before: Array.from({ length: count }, () => 0),
        after: Array.from({ length: count }, (_, index) => 10 + index),
      },
    },
  },
  duration: 8.8,
  count,
}));
const invalid = {
  ...sample,
  data: { ...sample.data, values: { before: [9, -1], after: [2, 3, 4, 5, 6] } },
  say: [],
};
const messages = [
  'data.values.before[1] must be at least 0',
  'data.values.before must contain one score per row',
  'say needs 4 lines, one per step (got 0)',
];

function rowsInOrder(svg: SVGSVGElement, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const suffix = String(index);
    const label = drawnPart(svg, `n${suffix}`);
    const value = drawnPart(svg, `v${suffix}`);
    const bar = drawnPart(svg, `b${suffix}`);
    const y = bar.getBoundingClientRect().top;
    const labelBox = label.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    expect(value.getAttribute('y')).toBe(label.getAttribute('y'));
    expect(value.getAttribute('transform')).toBe(label.parentElement?.getAttribute('transform'));
    expect(value.getAttribute('transform')).toBe(bar.getAttribute('transform'));
    expect(labelBox.top).toBeGreaterThan(y);
    expect(labelBox.bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().bottom + 1);
    expect(labelBox.right).toBeLessThan(bar.getBoundingClientRect().left);
    expect(valueBox.left).toBeGreaterThanOrEqual(bar.getBoundingClientRect().right - 0.1);
    return {
      y,
      name: label.textContent,
      score: value.textContent,
      width: Number(bar.getAttribute('width')),
    };
  }).sort((a, b) => a.y - b.y);
}

compareSuite({
  define: defineCustomElement,
  name: 'Ranking',
  sample,
  times: profile.times,
  ids: {
    playback: 'S13',
    geometry: 'S14',
    invalid: 'S15',
    reduced: 'S16',
    keyboard: 'S17',
    part: 'S18',
  },
  edges,
  assertGeometry(svg, count) {
    const order = rowsInOrder(svg, count);
    expect(order.map(({ score }) => score)).toEqual(
      Array.from({ length: count }, (_, index) => String(10 + count - 1 - index)),
    );
    order.forEach(({ name, width }, row) => {
      const index = count - 1 - row;
      expect(name.startsWith(`${String(index)} `)).toBe(true);
      expect(width).toBeCloseTo((10 + index) * 7.6, 2);
    });
  },
  assertReduced(svg, step) {
    const scores = step === 0 ? sample.data.values.before : sample.data.values.after;
    const indexes = step < 2 ? [0, 1, 2, 3, 4] : [3, 0, 1, 4, 2];
    const ranked = rowsInOrder(svg, indexes.length);
    expect(ranked.map(({ name, score }) => [name, score])).toEqual(
      indexes.map((index) => [sample.data.rows[index], String(scores[index])]),
    );
    indexes.forEach((index, row) => {
      expect(ranked[row]?.width).toBeCloseTo((scores[index] ?? 0) * 7.6, 2);
    });
  },
  countSelector: 'rect[part^="b"]',
  invalid,
  messages,
  override: {
    part: 'b0',
    paint: 'fill',
    token: '--ki-scene-mark',
    first: '[part="b0"]',
    other: '[part="b1"]',
    step: 0,
  },
});
