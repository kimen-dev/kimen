// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-key-phrase.js';
import { definition } from '../src/scenes/key-phrase.js';
import input from './fixtures/references/key-phrase/phrase/spec.json';
import { mountIdea, runIdeaTests, stageSvg, stylesheet } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

const longest = {
  ...input.data,
  phrase: 'كلمات '.repeat(9) + 'تلخيصه',
  keyword: 9,
  source: 'م'.repeat(60),
};

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [{ ...input.data, phrase: 'A '.repeat(28) + 'word', keyword: 28 }, input.data, longest],
  invalid: { ...input.data, keyword: 12, extra: true },
  ids: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
  rangeLanguage: { dir: 'rtl', lang: 'ar' },
  beats: (data) => [['ph'], ['ph', 'ul'], ['ph', 'ul', ...(data.source ? ['src'] : [])]],
  themePart: 'ph',
  themeTarget: 'text',
});

compareIdeaReference(input, 'phrase');

it('S2 keeps the 60-character RTL phrase and source complete under part-level typography', async () => {
  stylesheet(
    'ki-scene-key-phrase::part(ph) { --ki-scene-font-display: monospace; letter-spacing: 3px; }',
  );
  expect(Array.from(longest.phrase)).toHaveLength(60);
  expect(Array.from(longest.source)).toHaveLength(60);
  const scene = await mountIdea({ ...input, data: longest }, 'reduced', document.body, {
    dir: 'rtl',
    lang: 'ar',
  });
  await scene.goToStep(2);
  const svg = stageSvg(scene);
  const phrase = svg.querySelector<SVGTextElement>('[part="ph"] text');
  const source = svg.querySelector<SVGTextElement>('[part="src"] text');
  const marked = phrase?.querySelector<SVGTSpanElement>('tspan[fill]');
  const underline = svg.querySelector<SVGPathElement>('[part="ul"]');
  if (!phrase || !source || !marked || !underline) throw new Error('Missing RTL phrase parts');
  expect(getComputedStyle(phrase).fontFamily).toBe('monospace');
  expect(getComputedStyle(phrase).letterSpacing).toBe('3px');
  expect(phrase.getAttribute('direction')).toBe('rtl');
  expect(phrase.textContent).toBe(longest.phrase);
  expect(source.textContent).toBe(longest.source);
  expect(marked.textContent).toBe('تلخيصه');
  expect(phrase.getBBox().width).toBeLessThanOrEqual(500);
  expect(source.getBBox().width).toBeLessThanOrEqual(500);
  expect(underline.getTotalLength()).toBeCloseTo(marked.getBBox().width, 1);
});
