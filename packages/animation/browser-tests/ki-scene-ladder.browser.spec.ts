// @spec:271-scenes-ideas
import { expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-ladder.js';
import { definition } from '../src/scenes/ladder.js';
import input from './fixtures/references/ladder/three-rungs/spec.json';
import { mountIdea, runIdeaTests, stageSvg, stylesheet } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, case: '1' },
    input.data,
    {
      ...input.data,
      rungs: Array<string>(3).fill('W'.repeat(60)),
      case: 'W'.repeat(60),
      rule: 'W'.repeat(60),
      exception: 'W'.repeat(60),
    },
  ],
  invalid: { ...input.data, rungs: ['Rule', 'Many cases'], rule: 4 },
  ids: ['S31', 'S32', 'S33', 'S34', 'S35', 'S36'],
  beats() {
    const rungs = ['rl', 'rd0', 'rt0', 'rd1', 'rt1', 'rd2', 'rt2'];
    const cases = [...rungs, ...Array.from({ length: 30 }, (_, i) => `v${String(i)}`)];
    const threshold = [...cases, 'p', 'pt'];
    return [[...rungs, 'one', 'onet'], cases, threshold, [...threshold, 'co-line', 'co']];
  },
  themePart: 'rt0',
  themeTarget: 'text',
});

compareIdeaReference(input, 'three-rungs');

it('S32 keeps the wide rule label clear of the exception on both held frames', async () => {
  stylesheet('ki-scene-ladder { --ki-scene-font-body: Helvetica, sans-serif; }');
  const scene = await mountIdea({ ...input, data: { ...input.data, rule: 'W'.repeat(60) } });
  for (const index of [2, 3]) {
    await scene.goToStep(index);
    const svg = stageSvg(scene);
    const rule = svg.querySelector<SVGTextElement>('[part="pt"] text')?.getBBox();
    const bar = svg.querySelector<SVGRectElement>('[part="v14"]')?.getBBox();
    if (!rule || !bar) throw new Error('Missing rule or exception');
    expect(rule.x).toBeGreaterThan(bar.x + bar.width);
  }
});
