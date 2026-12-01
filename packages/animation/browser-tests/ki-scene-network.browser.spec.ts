// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
import { defineCustomElement } from '../dist/components/ki-scene-network.js';
import profile from './fixtures/references/network/card/profile.json';
import example from './fixtures/references/network/card/spec.json';
import { mechanismContract, mountMechanism, paintStyles, stageOf } from './mechanism-fixture.js';

function variants() {
  return [
    {
      input: { ...example, data: { nodes: ['Gateway', 'Payments'] } },
      parts: ['g', 'pa', 'g-failure', 'pa-failure'],
    },
    { input: example, parts: ['g', 'u', 'p', 'i', 'pa', 'db', 'p-failure'] },
  ];
}

mechanismContract({
  ids: ['S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14'],
  name: 'Network',
  example,
  define: defineCustomElement,
  ends: profile.times,
  variants: variants(),
  invalid: { ...example, data: { nodes: [7] }, say: [] },
  diagnostics: [
    'data.nodes needs 2 to 6 items (got 1)',
    'data.nodes[0] must be text',
    'say needs 4 lines, one per step (got 0)',
  ],
  restyle: ['u', 'i', 'node', 'fill'],
});

it('S9 runs the particles down the highlighted shafts between the boxes', async () => {
  paintStyles(base);
  const scene = await mountMechanism(example, { motion: 'full' });
  const svg = stageOf(scene);
  const shafts = ['eg2', 'e3'].map((part) => {
    const shaft = svg.querySelector<SVGPathElement>(`[part="${part}"]`);
    if (!shaft) throw new Error(`Missing route shaft ${part}`);
    return {
      part,
      start: shaft.getPointAtLength(0),
      end: shaft.getPointAtLength(shaft.getTotalLength()),
    };
  });
  const witnessed = new Set<string>();
  for (let frame = 0; frame < 14; frame++) {
    await scene.seek(2.8 + frame * 0.15);
    for (const particle of svg.querySelectorAll<SVGGElement>('g[part^="stream-"]')) {
      if (Number(getComputedStyle(particle).opacity) < 0.1) continue;
      const { e: x, f: y } = particle.transform.baseVal.getItem(0).matrix;
      for (const { part, start, end } of shafts) {
        if (x <= start.x + 1 || x >= end.x - 1) continue;
        const expectedY = start.y + ((end.y - start.y) * (x - start.x)) / (end.x - start.x);
        expect(y, part).toBeCloseTo(expectedY, 2);
        witnessed.add(part);
      }
    }
  }
  expect(witnessed).toEqual(new Set(['eg2', 'e3']));
});
