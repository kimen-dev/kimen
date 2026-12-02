// @spec:265-scenes-things
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-map.js';
import profile from './fixtures/references/map/three-places/profile.json';
import input from './fixtures/references/map/three-places/spec.json';
import { runThingsTests, type ThingsElement } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: { ...input, data: { places: Array<string>(n).fill(long), note: long } },
  time: 8.399,
  selector: '[part="n"], [part="s"], circle[part^="site"]',
  count: n,
  async inspect(scene: ThingsElement, svg: SVGSVGElement) {
    const route = svg.querySelector<SVGPathElement>('[part="rt"]');
    const marker = svg.querySelector<SVGGElement>('[part="tk"]');
    if (!route || !marker) throw new Error('Missing Map route or marker');
    const places = [
      ...svg.querySelectorAll<SVGCircleElement>('[part="n"], [part="s"], circle[part^="site"]'),
    ];
    const centers = places.map((place) => {
      const x = place.getAttribute('cx');
      const y = place.getAttribute('cy');
      if (x === null || y === null) throw new Error('Missing authored Map center');
      return [Number(x), Number(y)] as const;
    });
    expect(new Set(centers.map(([x, y]) => `${String(x)} ${String(y)}`)).size).toBe(n);
    const end = route.getPointAtLength(route.getTotalLength());
    const start = route.getPointAtLength(0);
    const coordinates = route.getAttribute('d')?.match(/-?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/giu);
    expect(coordinates?.slice(0, 2).map(Number)).toEqual(centers.at(-2));
    expect(coordinates?.slice(-2).map(Number)).toEqual(centers.at(-1));
    // Firefox approximates cubic path lengths and can report a point a fraction
    // of a stage unit before the authored endpoint.
    const expectedEnd = centers.at(-1);
    if (!expectedEnd) throw new Error('Missing Map destination');
    expect(start.x).toBeCloseTo(centers.at(-2)?.[0] ?? NaN, 3);
    expect(start.y).toBeCloseTo(centers.at(-2)?.[1] ?? NaN, 3);
    expect(end.x).toBeCloseTo(expectedEnd[0], 3);
    expect(end.y).toBeCloseTo(expectedEnd[1], 3);
    const middle = route.getPointAtLength(route.getTotalLength() / 2);
    expect(
      Math.abs(
        middle.y - (start.y + ((end.y - start.y) * (middle.x - start.x)) / (end.x - start.x)),
      ),
    ).toBeGreaterThan(1);
    const trip = n === 2 ? 5.8 : 6;
    for (const [time, expected] of [
      [trip + 0.3, start],
      [trip + 1.1, middle],
      [trip + 1.91, end],
    ] as const) {
      await scene.seek(time);
      const position = marker.transform.baseVal.getItem(0).matrix;
      expect(position.e).toBeCloseTo(expected.x, 1);
      expect(position.f).toBeCloseTo(expected.y, 1);
    }
  },
}));

runThingsTests({
  tag: 'ki-scene-map',
  name: 'Map',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/map/three-places/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S25', 'S26', 'S27', 'S28', 'S29', 'S30'],
  invalid: { places: [7], note: {} },
  diagnostics: [
    'data.places needs 2 to 6 items (got 1)',
    'data.places[0] must be text',
    'data.note must be text',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 0, part: 'nt', other: 'st', token: '--ki-scene-ink', target: 'text' },
  reference: [
    // The coast uses Kimen's accessible connector paint.
    { part: 'land', kind: 'path', keys: [], path: true, paint: ['fill'] },
    {
      part: 'rt',
      kind: 'path',
      keys: [],
      path: true,
      draw: true,
      paint: ['stroke', 'stroke-linecap'],
    },
    { part: 'n', kind: 'circle', keys: ['cx', 'cy', 'r'], worldCenter: true },
    { part: 'c', kind: 'circle', keys: ['cx', 'cy', 'r'], worldCenter: true },
    { part: 's', kind: 'circle', keys: ['cx', 'cy', 'r'], worldCenter: true },
    { part: 'tk', kind: 'circle', keys: ['r'], worldCenter: true, paint: ['fill'] },
    { part: 'st', kind: 'text', keys: ['x', 'y'] },
    { part: 'note', kind: 'text', keys: ['x', 'y'] },
  ],
});
