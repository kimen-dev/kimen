import { afterEach, beforeAll, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';

import { defineCustomElements } from '../loader/index.js';
import { examples } from './code-ai-cases.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only shared SVG verifier.
import { isSceneSvgText, svgTextMeasurement } from '../../elements/browser-tests/contracts.js';
import { inspectStagePaint } from './code-ai-paint.js';
import { mountCodeAi, stage } from './code-ai-scene-fixture.js';

const profiles = import.meta.glob<{ times: number[] }>(
  './fixtures/references/*/card/profile.json',
  { import: 'default', eager: true },
);

beforeAll(async () => {
  await defineCustomElements();
});
afterEach(() => {
  document.body.replaceChildren();
});

for (const example of examples) {
  for (const [install, stylesheet] of [
    ['full', base],
    ['compact', core + sceneCss],
  ] as const) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${example.type} ${install} ${theme} ${scheme} keeps its held frames legible`, async () => {
          const style = document.createElement('style');
          style.textContent = stylesheet + material3;
          const parent = document.createElement('section');
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(style, parent);
          const input =
            example.type === 'sorting'
              ? { ...example, data: { values: ['5', '-2', '7', '3', '6', '1', '0'] } }
              : example;
          const scene = await mountCodeAi(input, parent);
          scene.motion = 'full';
          const profile = profiles[`./fixtures/references/${example.type}/card/profile.json`];
          if (!profile) throw new Error('Missing held frames');
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency'] as const) {
            parent.removeAttribute('data-ki-contrast');
            parent.removeAttribute('data-ki-transparency');
            if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
            if (mode === 'reduced-transparency')
              parent.setAttribute('data-ki-transparency', 'reduce');
            for (const time of profile.times) {
              await scene.seek(time);
              const { checks, translucent } = inspectStagePaint(stage(scene), mode);
              expect(checks.size).toBeGreaterThan(0);
              if (mode !== 'standard') expect(translucent, mode).toEqual([]);
              const painted = new Set<string>();
              for (const [node, { part, ratio, minimum }] of checks) {
                expect(ratio, `${mode} ${part} ${node.localName}`).toBeGreaterThanOrEqual(minimum);
                painted.add(part);
              }
              if (example.type === 'sorting') expect(painted.has('axis')).toBe(true);
              if (example.type === 'agent-loop') {
                expect(painted.has('dn')).toBe(true);
                expect(painted.has('up')).toBe(true);
              }
            }
          }
        });
      }
    }
  }
}

it('verifies only the SVG runs whose actual paint meets the floor', async () => {
  const style = document.createElement('style');
  style.textContent = base;
  document.body.append(style);
  const input = examples.find((scene) => scene.type === 'agent-loop');
  if (!input) throw new Error('Missing Agent loop example');
  const scene = await mountCodeAi(input);
  await scene.seek(8.6);
  const svg = stage(scene);
  const run = svg.querySelector<SVGTSpanElement>('[part="anst"] tspan');
  const panel = svg.querySelector('[part="ans"] rect');
  if (!run || !panel) throw new Error('Missing painted answer');
  expect(isSceneSvgText(run)).toBe(true);
  expect(isSceneSvgText(scene)).toBe(false);
  expect(svgTextMeasurement(run).ratio).toBeGreaterThanOrEqual(4.5);
  run.style.fill = getComputedStyle(panel).fill;
  expect(svgTextMeasurement(run).ratio).toBeLessThan(4.5);
});
