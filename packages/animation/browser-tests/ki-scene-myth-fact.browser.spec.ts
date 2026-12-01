// @spec:271-scenes-ideas
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-myth-fact.js';
import { definition } from '../src/scenes/myth-fact.js';
import input from './fixtures/references/myth-fact/two-lines/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, mythText: ['A belief', 'goes here.'] },
    input.data,
    {
      ...input.data,
      mythText: ['W'.repeat(60), '界'.repeat(60)],
      factText: ['W'.repeat(60), '界'.repeat(60)],
    },
  ],
  invalid: { ...input.data, mythText: ['A belief'], factText: ['One', 'Two', 'Three'] },
  ids: ['S25', 'S26', 'S27', 'S28', 'S29', 'S30'],
  beats: () => [
    ['m', 'm1', 'm2'],
    ['m', 'm1', 'm2', 'm1-strike', 'm2-strike'],
    ['m', 'm1', 'm2', 'm1-strike', 'm2-strike', 'r', 'r1', 'r2'],
  ],
  checkRange(svg, data, index) {
    const check = (part: string, label: string, lines: readonly string[]) => {
      expect(svg.querySelector(`[part="${part}"] text`)?.textContent).toBe(label);
      for (const [row, line] of lines.entries()) {
        expect(svg.querySelector(`[part="${part}${String(row + 1)}"] text`)?.textContent).toBe(
          line,
        );
      }
    };
    check('m', data.myth, data.mythText);
    if (index === 2) check('r', data.fact, data.factText);
  },
  themePart: 'm',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'two-lines');
