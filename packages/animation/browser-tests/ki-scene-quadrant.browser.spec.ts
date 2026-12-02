// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-quadrant.js';
import { expect } from 'vitest';

import { compareSuite, drawnPart, hiddenPart } from './compare-fixture.js';
import profile from './fixtures/references/quadrant/six-items/profile.json';
import sample from './fixtures/references/quadrant/six-items/playback.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 6].map((count) => ({
  input: {
    ...sample,
    data: {
      ...sample.data,
      items: Array.from({ length: count }, () => long),
      placements: Array.from({ length: count }, () => 3),
    },
  },
  duration: 8.2,
  count,
}));
const invalid = {
  ...sample,
  data: { ...sample.data, quadrants: sample.data.quadrants.slice(1), placements: [0, 4] },
};
const messages = [
  'data.quadrants needs 4 items (got 3)',
  'data.placements[1] must be one of: 0, 1, 2, 3',
  'data.placements must contain one quadrant index per item',
];

function itemInRegion(svg: SVGSVGElement, index: number, region: number) {
  const suffix = String(index);
  const mark = drawnPart(svg, `d${suffix}`);
  const label = drawnPart(svg, `t${suffix}`);
  const x = Number(mark.getAttribute('cx'));
  const y = Number(mark.getAttribute('cy'));
  expect(Number(x > 335) + 2 * Number(y > 172)).toBe(region);
  expect(mark.getAttribute('transform')).toBe('translate(0 0)');
  // The card anchors each label at (x + 13, y + 5). Firefox includes font
  // bearings in getBBox, so S32 and S34 check the anchor and containment separately.
  expect(label.getAttribute('x')).toBe(String(x + 13));
  expect(label.getAttribute('y')).toBe(String(y + 5));
  expect(getComputedStyle(label).textAnchor).toBe('start');
  expect(label.closest('[part]')?.getAttribute('transform')).toBe(mark.getAttribute('transform'));

  const box = label.getBBox();
  expect(box.x).toBeGreaterThan(x + Number(mark.getAttribute('r')));
  expect(box.y + box.height / 2).toBeCloseTo(y, -1);
  expect(box.x + box.width).toBeLessThan(region % 2 === 0 ? 335 : 640);
  expect(box.y).toBeGreaterThan(region < 2 ? 40 : 172);
  expect(box.y + box.height).toBeLessThan(region < 2 ? 172 : 300);
  return label.textContent;
}

compareSuite({
  define: defineCustomElement,
  name: '2×2 matrix',
  sample,
  times: profile.times,
  ids: {
    playback: 'S31',
    geometry: 'S32',
    invalid: 'S33',
    reduced: 'S34',
    keyboard: 'S35',
    part: 'S36',
  },
  edges,
  assertGeometry(svg, count) {
    for (let index = 0; index < count; index += 1) itemInRegion(svg, index, 3);
    for (let index = 0; index < 4; index += 1) {
      const header = drawnPart(svg, `q${String(index)}`);
      const x = Number(header.getAttribute('x'));
      const y = Number(header.getAttribute('y'));
      expect(Number(x > 335) + 2 * Number(y > 172)).toBe(index);
    }
    expect(drawnPart(svg, 'dv').getAttribute('d')).toMatch(/^M335 /u);
    expect(drawnPart(svg, 'dh').getAttribute('d')).toMatch(/^M108 172/u);
  },
  assertReduced(svg, step) {
    for (const [index, name] of sample.data.items.entries()) {
      if (step < 2) hiddenPart(svg, `d${String(index)}`);
      else expect(itemInRegion(svg, index, sample.data.placements[index] ?? -1)).toBe(name);
    }
    if (step === 3) {
      const first = drawnPart(svg, 'd0');
      const other = drawnPart(svg, 'd2');
      expect(Number(getComputedStyle(first).opacity)).toBeGreaterThan(
        Number(getComputedStyle(other).opacity),
      );
    }
  },
  countSelector: 'circle[part^="d"]',
  invalid,
  messages,
  override: {
    part: 'q0',
    paint: 'fill',
    token: '--ki-scene-ink-muted',
    first: '[part="q0"] text',
    other: '[part="q1"] text',
    step: 1,
  },
});
