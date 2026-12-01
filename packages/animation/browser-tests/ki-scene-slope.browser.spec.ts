// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-slope.js';
import { expect } from 'vitest';

import { compareSuite, drawnPart, hiddenPart } from './compare-fixture.js';
import profile from './fixtures/references/slope/six-rows/profile.json';
import sample from './fixtures/references/slope/six-rows/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 6].map((count) => ({
  input: {
    ...sample,
    data: {
      ...sample.data,
      rows: Array.from({ length: count }, (_, index) => ({
        left: `${long.slice(0, 40)}  ${String(index - 6)}`,
        right: `3  ${long.slice(0, 40)}`,
      })),
    },
  },
  duration: 8.4,
  count,
}));
const invalid = {
  ...sample,
  data: {
    ...sample.data,
    rows: [
      ...sample.data.rows,
      { left: 'Example  999999999999.00000001 s', right: '2 ms  Example' },
    ],
  },
  say: [],
};
const messages = [
  'data.rows needs 2 to 6 items (got 7)',
  'data.rows[6].left must contain a label, two spaces and a decimal value with an optional unit',
  'data.rows[6].right must use the same unit across all endpoints',
  'say needs 4 lines, one per step (got 0)',
];

function paired(svg: SVGSVGElement, index: number) {
  const left = drawnPart(svg, `p${String(index)}`);
  const right = drawnPart(svg, `q${String(index)}`);
  const line = drawnPart(svg, `l${String(index)}`);
  for (const [verb, mark, side, label, end] of [
    ['M', left, 'left', 'tl', 210],
    ['L', right, 'right', 'tr', 430],
  ] as const) {
    const target = drawnPart(svg, label + String(index));
    const x = Number(mark.getAttribute('cx'));
    const y = Number(mark.getAttribute('cy'));
    expect(line.getAttribute('d')).toContain(`${verb}${String(x)} ${String(y)}`);
    const labelY = Number(target.getAttribute('y')) - 5;
    if (Math.abs(labelY - y) > 0.001) {
      expect(drawnPart(svg, `leader-${side}${String(index)}`).getAttribute('d')).toBe(
        `M${String(x)} ${String(y)}L${String(end)} ${String(labelY)}`,
      );
    }
  }
}

compareSuite({
  define: defineCustomElement,
  name: 'Slope chart',
  sample,
  times: profile.times,
  ids: {
    playback: 'S19',
    geometry: 'S20',
    invalid: 'S21',
    reduced: 'S22',
    keyboard: 'S23',
    part: 'S24',
  },
  edges,
  assertGeometry(svg, count) {
    for (let index = 0; index < count; index += 1) {
      paired(svg, index);
      expect(
        drawnPart(svg, `tl${String(index)}`).textContent.endsWith(`  ${String(index - 6)}`),
      ).toBe(true);
      expect(drawnPart(svg, `tr${String(index)}`).textContent).toMatch(/^3 {2}/u);
    }
    expect(svg.querySelector('[part="leader-right1"]')).not.toBeNull();
  },
  assertReduced(svg, step) {
    for (const [index, row] of sample.data.rows.entries()) {
      const suffix = String(index);
      expect(drawnPart(svg, `tl${suffix}`).textContent).toBe(row.left);
      if (step === 0) {
        hiddenPart(svg, `q${suffix}`);
        hiddenPart(svg, `l${suffix}`);
      } else {
        expect(drawnPart(svg, `tr${suffix}`).textContent).toBe(row.right);
        paired(svg, index);
      }
    }
    if (step === 3) {
      expect(getComputedStyle(drawnPart(svg, 'l4')).stroke).toBe(
        getComputedStyle(drawnPart(svg, 'p4')).fill,
      );
      expect(getComputedStyle(drawnPart(svg, 'l0')).stroke).not.toBe(
        getComputedStyle(drawnPart(svg, 'l4')).stroke,
      );
    }
  },
  countSelector: 'circle[part^="p"]',
  invalid,
  messages,
  override: {
    part: 'hl',
    paint: 'fill',
    token: '--ki-scene-ink-muted',
    first: '[part="hl"] text',
    other: '[part="hr"] text',
    step: 1,
  },
});
