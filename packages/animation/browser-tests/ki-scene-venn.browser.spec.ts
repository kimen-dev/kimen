// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-venn.js';
import { expect } from 'vitest';

import { compareSuite, drawnPart, hiddenPart } from './compare-fixture.js';
import profile from './fixtures/references/venn/two-sets/profile.json';
import sample from './fixtures/references/venn/two-sets/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 6].map((count) => {
  const items = Array.from({ length: count }, () => long);
  return {
    input: {
      ...sample,
      data: { a: { name: long, items }, b: { name: long, items }, shared: items, name: long },
    },
    duration: 8.4,
    count,
  };
});
const invalid = {
  ...sample,
  data: { ...sample.data, a: { ...sample.data.a, items: ['One'] }, c: sample.data.b },
  say: [],
};
const messages = [
  'data.c is not a field of venn',
  'data.a.items needs 2 to 6 items (got 1)',
  'say needs 4 lines, one per step (got 0)',
];

function memberInRegion(svg: SVGSVGElement, region: 'a' | 'b' | 'i', index: number) {
  const glyphs = drawnPart(svg, region + String(index));
  expect(glyphs.textContent, `Visible ${region}${String(index)} member`).toBeTruthy();
  const box = glyphs.getBBox();
  const corners = [
    [box.x, box.y],
    [box.x + box.width, box.y],
    [box.x, box.y + box.height],
    [box.x + box.width, box.y + box.height],
  ] as const;
  const inside = (center: number) =>
    corners.every(([x, y]) => Math.hypot(x - center, y - 178) <= 95.1);
  const label = `${region}${String(index)} ${glyphs.textContent} at ${JSON.stringify(corners)}`;
  expect(inside(region === 'b' ? 370 : 270), label).toBe(true);
  if (region === 'i') {
    expect(inside(370), label).toBe(true);
  } else {
    // The full label sits outside the other circle's horizontal extent.
    if (region === 'a') expect(box.x + box.width).toBeLessThanOrEqual(275);
    else expect(box.x).toBeGreaterThanOrEqual(365);
  }
  return glyphs.textContent;
}

compareSuite({
  define: defineCustomElement,
  name: 'Intersection',
  sample,
  times: profile.times,
  ids: {
    playback: 'S25',
    geometry: 'S26',
    invalid: 'S27',
    reduced: 'S28',
    keyboard: 'S29',
    part: 'S30',
  },
  edges,
  assertGeometry(svg, count) {
    for (const region of ['a', 'b', 'i'] as const) {
      for (let index = 0; index < count; index += 1) memberInRegion(svg, region, index);
    }
  },
  assertReduced(svg, step) {
    const outlines = ['a-outline', 'b-outline'].map((id) => drawnPart(svg, id));
    expect(outlines.map((path) => path.getAttribute('transform'))).toEqual(
      step === 0 ? ['translate(-60 0)', 'translate(60 0)'] : ['translate(0 0)', 'translate(0 0)'],
    );
    if (step < 2) {
      hiddenPart(svg, 'i0');
      hiddenPart(svg, 'i1');
    } else {
      for (const [region, values] of [
        ['a', sample.data.a.items],
        ['b', sample.data.b.items],
        ['i', sample.data.shared],
      ] as const) {
        for (const [index, value] of values.entries())
          expect(memberInRegion(svg, region, index)).toBe(value);
      }
    }
    if (step === 3) expect(drawnPart(svg, 'co').textContent).toBe(sample.data.name);
    else hiddenPart(svg, 'co');
  },
  countSelector: '[part^="i"] text',
  invalid,
  messages,
  override: {
    part: 'ta',
    paint: 'fill',
    token: '--ki-scene-ink',
    first: '[part="ta"] text',
    other: '[part="tb"] text',
    step: 1,
  },
});
