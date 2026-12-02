// @spec:265-scenes-things
import { expect } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-cutaway.js';
import profile from './fixtures/references/cutaway/four-entries/profile.json';
import input from './fixtures/references/cutaway/four-entries/spec.json';
import { expectInside, runThingsTests, type ThingsElement } from './things-fixture.js';

const long = 'W'.repeat(60);
const cases = [
  input,
  ...[2, 6].map((n) => ({
    ...input,
    data: { outside: long, face: long, side: long, inner: Array<string>(n).fill(long) },
  })),
];
const titles = ['srt', 'btt', 'slt', 'inner0', 'inner1'];
const panels = ['sr', 'bt', 'sl', 'in0', 'in1'];
const limits = cases.map((example) => ({
  input: example,
  fontScale: 1.15,
  time: 8.999,
  selector:
    '[part="srt"] text, [part="btt"] text, [part="slt"] text, [part^="inner"] text, [part="slv"] text',
  count: example.data.inner.length,
  async inspect(scene: ThingsElement, svg: SVGSVGElement) {
    const wrappers = example.data.inner.length - 1;
    for (let index = 0; index < wrappers; index += 1) {
      expectInside(
        svg,
        `[part="${titles[index] ?? ''}"] text`,
        `[part="${panels[index] ?? ''}"] rect`,
      );
    }
    expectInside(svg, '[part="slv"] text', `[part="${panels[wrappers - 1] ?? ''}"] rect`);
    expectInside(svg, '[part="st"] text', '[part="st"] rect');
    await scene.seek(2.199);
    expectInside(svg, '[part="facet"] text', '[part="face"]');
    expect(svg.querySelector('[part="tag"] text')?.textContent.trim().length).toBeGreaterThan(0);
  },
}));

runThingsTests({
  tag: 'ki-scene-cutaway',
  name: 'Cutaway',
  define: defineCustomElement,
  input,
  profile,
  inlineDemo: true,
  captured: import.meta.glob<unknown>(
    './fixtures/references/cutaway/four-entries/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S13', 'S14', 'S15', 'S16', 'S17', 'S18'],
  invalid: { outside: 'Object', face: 7, inner: ['Only one'], side: [] },
  diagnostics: [
    'data.face must be text',
    'data.inner needs 2 to 6 items (got 1)',
    'data.side must be text',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 0, part: 'tag', other: 'facet', token: '--ki-scene-ink-muted', target: 'text' },
  reference: [
    { part: 'shell', kind: 'rect', keys: ['x', 'y', 'width', 'height'], paint: ['fill'] },
    { part: 'face', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'sr', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'bt', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'sl', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'st', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'tag', kind: 'text', keys: ['x', 'y'] },
    { part: 'facet', kind: 'text', keys: ['x', 'y'] },
    { part: 'srt', kind: 'text', keys: ['x', 'y'] },
    { part: 'btt', kind: 'text', keys: ['x', 'y'] },
    { part: 'slt', kind: 'text', keys: ['x', 'y'] },
    { part: 'slv', kind: 'text', keys: ['x', 'y'] },
  ],
});
