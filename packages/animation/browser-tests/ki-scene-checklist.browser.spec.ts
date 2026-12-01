// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-checklist.js';
import { definition } from '../src/scenes/checklist.js';
import input from './fixtures/references/checklist/four-items/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, items: input.data.items.slice(0, 2) },
    input.data,
    ...[3, 5, 6].map((count) => ({
      ...input.data,
      items: Array<string>(count).fill('W'.repeat(60)),
    })),
  ],
  invalid: { ...input.data, items: [7, ...Array<string>(6).fill('Item')], extra: true },
  ids: ['S37', 'S38', 'S39', 'S40', 'S41', 'S42'],
  beats(data) {
    const rows = data.items.map((_, i) => [`c${String(i)}`, `k${String(i)}`, `t${String(i)}`]);
    return [
      ['h'],
      ...rows
        .slice(0, Math.min(5, rows.length))
        .map((_, i) => ['h', ...rows.slice(0, i === 4 ? rows.length : i + 1).flat()]),
    ];
  },
  themePart: 'h',
  themeTarget: 'text',
});

compareIdeaReference(input, 'four-items');
