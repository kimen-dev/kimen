// @spec:270-scenes-mechanisms-b
import { defineCustomElement } from '../dist/components/ki-scene-tree.js';
import profile from './fixtures/references/tree/card/profile.json';
import example from './fixtures/references/tree/card/spec.json';
import { mechanismContract } from './mechanism-fixture.js';

function variants() {
  const nodes = example.data.nodes.map(
    (label) => `${label} with an intentionally long description`,
  );
  return [
    {
      input: { ...example, data: { nodes: nodes.slice(0, 2) }, say: example.say.slice(0, 3) },
      parts: ['html', 'head'],
    },
    {
      input: { ...example, data: { nodes } },
      parts: ['html', 'head', 'body', 'title', 'header', 'main', 'footer', 'article', 'aside'],
    },
  ];
}

mechanismContract({
  ids: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'],
  name: 'Tree',
  example,
  define: defineCustomElement,
  ends: profile.times,
  variants: variants(),
  invalid: { ...example, data: { nodes: [''] }, say: [] },
  diagnostics: [
    'data.nodes needs 2 to 9 items (got 1)',
    'data.nodes[0] must not be blank',
    'say needs 3 lines, one per step (got 0)',
  ],
  restyle: ['html', 'head', 'node', 'fill'],
});
