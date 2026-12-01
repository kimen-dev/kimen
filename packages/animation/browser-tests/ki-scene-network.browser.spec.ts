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
  await scene.seek(3.2);
  const svg = stageOf(scene);
  const request = svg.querySelector<SVGPathElement>('[part="rq"]');
  expect(request).toBeTruthy();
  const length = request?.getTotalLength() ?? 0;
  const shaft = svg.querySelector<SVGPathElement>('[part="eg2"]');
  const start = shaft?.getPointAtLength(0);
  const end = shaft?.getPointAtLength(shaft.getTotalLength());
  expect(start).toBeTruthy();
  expect(end).toBeTruthy();
  let witnessed = 0;
  for (let distance = 0; distance < length; distance += 1) {
    const point = request?.getPointAtLength(distance);
    if (!point || !start || !end || point.x <= start.x + 1 || point.x >= end.x - 1) continue;
    const expectedY = start.y + ((end.y - start.y) * (point.x - start.x)) / (end.x - start.x);
    expect(point.y).toBeCloseTo(expectedY, 2);
    witnessed++;
  }
  expect(witnessed).toBeGreaterThan(10);
});
