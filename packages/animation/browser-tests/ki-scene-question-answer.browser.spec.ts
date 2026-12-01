// @spec:271-scenes-ideas
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-question-answer.js';
import { definition } from '../src/scenes/question-answer.js';
import input from './fixtures/references/question-answer/two-lines/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, question: ['What?', 'Really?'] },
    input.data,
    {
      ...input.data,
      question: ['W'.repeat(60), '界'.repeat(60)],
      answer: ['W'.repeat(60), '界'.repeat(60)],
    },
  ],
  invalid: { ...input.data, question: ['What?'], answer: ['One', 'Two', 'Three'] },
  ids: ['S19', 'S20', 'S21', 'S22', 'S23', 'S24'],
  beats: () => [
    ['f', 'f1', 'f2'],
    ['f', 'f1', 'f2', 'bar', 'pz'],
    ['b', 'b1', 'b2'],
  ],
  checkRange(svg, data, index) {
    const face = index === 2 ? 'b' : 'f';
    const bounds = svg.querySelector<SVGRectElement>(`[part="${face}"] rect`)?.getBBox();
    if (!bounds) throw new Error('Missing card face');
    for (const [line, value] of (index === 2 ? data.answer : data.question).entries()) {
      const row = svg.querySelector<SVGTextElement>(`[part="${face}${String(line + 1)}"] text`);
      if (!row) throw new Error('Missing card text');
      expect(row.textContent).toBe(value);
      const box = row.getBBox();
      expect(box.x).toBeGreaterThanOrEqual(bounds.x);
      expect(box.y).toBeGreaterThanOrEqual(bounds.y);
      expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
      expect(box.y + box.height).toBeLessThanOrEqual(bounds.y + bounds.height);
    }
  },
  themePart: 'f',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'two-lines');
