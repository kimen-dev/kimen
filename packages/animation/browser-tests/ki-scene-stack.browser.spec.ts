// @spec:265-scenes-things
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-stack.js';
import profile from './fixtures/references/stack/five-layers/profile.json';
import input from './fixtures/references/stack/five-layers/spec.json';
import { bounds, expectInside, runThingsTests, type ThingsElement } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: {
    ...input,
    data: { layers: Array.from({ length: n }, () => ({ label: long, note: long })) },
  },
  time: n === 2 ? 3.999 : 4.599,
  selector: '[part^="l"] > rect',
  count: n,
  async inspect(scene: ThingsElement, svg: SVGSVGElement) {
    const first = svg.querySelector('[part="l0"] rect');
    const marker = svg.querySelector<SVGCircleElement>('[part="tk"] circle');
    const layers = [...svg.querySelectorAll<SVGRectElement>('[part^="l"] > rect')];
    if (!first || !marker) throw new Error('Missing Stack marker or layers');
    const neutral = getComputedStyle(first).fill;
    for (const index of layers.keys()) {
      expectInside(svg, `[part="l${String(index)}"] text`, `[part="l${String(index)}"] rect`);
      expect(svg.querySelector(`[part="d${String(index)}"] text`)).not.toBeNull();
    }
    const visited = [new Set<number>(), new Set<number>()] as const;
    const start = n === 2 ? 4.1 : 4.7;
    const end = n === 2 ? 6.2 : 7.4;
    const duration = n === 2 ? 8.6 : 10.4;
    for (let time = start; time < duration; time += 0.075) {
      await scene.seek(time);
      const mark = bounds(svg, marker);
      const y = mark.y + mark.height / 2;
      const carrying = layers.findIndex((layer) => {
        const { top, bottom } = bounds(svg, layer);
        return y >= top && y <= bottom;
      });
      if (carrying < 0) continue;
      visited[time < end ? 0 : 1].add(carrying);
      expect(
        layers.flatMap((layer, index) => (getComputedStyle(layer).fill === neutral ? [] : [index])),
        String(time),
      ).toEqual([carrying]);
    }
    expect(visited.map((layers) => layers.size)).toEqual([n, n]);
  },
}));

runThingsTests({
  tag: 'ki-scene-stack',
  name: 'Stack of layers',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/stack/five-layers/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
  invalid: { layers: [{ label: 7 }] },
  diagnostics: [
    'data.layers needs 2 to 6 items (got 1)',
    'data.layers[0].label must be text',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 0, part: 'l0', other: 'l1', token: '--ki-scene-node', target: 'rect' },
  reference: [
    { part: 'l0', kind: 'rect', keys: ['x', 'y', 'width', 'height'], paint: ['fill'] },
    { part: 'l2', kind: 'rect', keys: ['x', 'y', 'width', 'height'], paint: ['fill'] },
    { part: 'l4', kind: 'rect', keys: ['x', 'y', 'width', 'height'], paint: ['fill'] },
    { part: 'tk', kind: 'circle', keys: ['r'], worldCenter: true },
  ],
});
