// @spec:270-scenes-mechanisms-b
import { defineCustomElement } from '../dist/components/ki-scene-network.js';
import profile from './fixtures/references/network/card/profile.json';
import example from './fixtures/references/network/card/spec.json';
import { mechanismContract } from './mechanism-fixture.js';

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
