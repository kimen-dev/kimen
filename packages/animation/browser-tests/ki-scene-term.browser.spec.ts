// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-term.js';
import { definition } from '../src/scenes/term.js';
import input from './fixtures/references/term/three-examples/spec.json';
import { mountIdea, runIdeaTests, stageSvg, stylesheet } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, examples: ['dog', 'cat'], points: ['dog', 'cat'] },
    input.data,
    ...[4, 5, 6].map((count) => ({
      ...input.data,
      examples: Array<string>(count).fill('Wide example '.repeat(4)),
      points: Array<string>(count).fill('Wide point '.repeat(5)),
    })),
  ],
  invalid: { ...input.data, definition: ['A line'], points: ['dog', 'cat'] },
  ids: ['S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
  beats(data) {
    const initial = ['t', ...(data.note ? ['note'] : [])];
    const defined = [...initial, 'd1', 'd2'];
    const examples = [...defined, ...data.examples.map((_, i) => `v${String(i)}`)];
    const points = data.points.flatMap((_, i) => [`p${String(i)}`, `pl${String(i)}`]);
    return [initial, defined, examples, [...examples, 'fr', ...points, 'lk', 'ck']];
  },
  themePart: 't',
  themeTarget: 'text',
});

compareIdeaReference(input, 'three-examples');

it('S8 keeps the last two point labels apart on the held six-point plot', async () => {
  stylesheet('ki-scene-term { --ki-scene-font-body: Helvetica, sans-serif; }');
  const scene = await mountIdea({
    ...input,
    data: {
      ...input.data,
      examples: Array<string>(6).fill('Wide example'),
      points: Array<string>(6).fill('W'.repeat(14)),
    },
  });
  await scene.goToStep(3);
  const svg = stageSvg(scene);
  const left = svg.querySelector<SVGTextElement>('[part="pl4"] text')?.getBBox();
  const right = svg.querySelector<SVGTextElement>('[part="pl5"] text')?.getBBox();
  if (!left || !right) throw new Error('Missing final point labels');
  expect(left.x + left.width).toBeLessThan(right.x);
});
