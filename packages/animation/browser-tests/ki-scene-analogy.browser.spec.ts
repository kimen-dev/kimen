// @spec:271-scenes-ideas
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-analogy.js';
import { definition } from '../src/scenes/analogy.js';
import input from './fixtures/references/analogy/three-pairs/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, pairs: input.data.pairs.slice(0, 2) },
    input.data,
    ...[4, 5, 6].map((length) => ({
      ...input.data,
      pairs: Array.from({ length }, () => ({
        concept: 'Concept '.repeat(7),
        everyday: 'Example '.repeat(7),
        note: 'Explanation '.repeat(5),
      })),
    })),
  ],
  invalid: {
    ...input.data,
    pairs: Array.from({ length: 7 }, () => ({ concept: 1, everyday: 'Fridge' })),
    extra: true,
  },
  ids: ['S13', 'S14', 'S15', 'S16', 'S17', 'S18'],
  beats(data) {
    const overview = [
      'hl',
      'hr',
      ...data.pairs.flatMap((_, i) => [`l${String(i)}`, `r${String(i)}`]),
    ];
    const links = data.pairs.map((_, i) => `c${String(i)}`);
    return [
      overview,
      ...links
        .slice(0, Math.min(5, links.length))
        .map((_, i) => [...overview, ...links.slice(0, i === 4 ? links.length : i + 1)]),
    ];
  },
  checkRange(svg, data) {
    for (const [index, pair] of data.pairs.entries()) {
      // The box can wrap or shorten a label. A supplied note still owns a separate painted row.
      const owner = svg.querySelector(`[part="r${String(index)}"]`);
      const labels = [...(owner?.querySelectorAll('text') ?? [])]
        .map((label) => label.textContent.replace(/…$/u, '').trimEnd())
        .filter(Boolean);
      expect(labels.some((label) => pair.everyday.startsWith(label))).toBe(true);
      expect(
        labels.some((label) => pair.note.startsWith(label)),
        `note for pair ${String(index + 1)}`,
      ).toBe(true);
    }
  },
  themePart: 'l0',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'three-pairs');
