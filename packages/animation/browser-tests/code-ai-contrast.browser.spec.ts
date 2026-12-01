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
import { mountCodeAi, paintOpacity } from './code-ai-scene-fixture.js';

const profiles = import.meta.glob<{ times: number[] }>(
  './fixtures/references/*/card/profile.json',
  { import: 'default', eager: true },
);

function paintRatio(context: CanvasRenderingContext2D, paint: string, backdrop: string): number {
  const values = [paint, backdrop].map((ink) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = backdrop;
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = ink;
    context.fillRect(0, 0, 1, 1);
    const bytes = context.getImageData(0, 0, 1, 1).data;
    const linear = (index: number) => {
      const channel = (bytes[index] ?? 0) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
  });
  const [ink = 0, background = 0] = values;
  return (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05);
}

function checkStage(svg: SVGSVGElement, context: CanvasRenderingContext2D): void {
  const backdrop = getComputedStyle(svg).backgroundColor;
  const panels: { bounds: DOMRect; fill: string }[] = [];
  let textCount = 0;
  for (const shape of svg.querySelectorAll('rect, text, circle, path[marker-end]')) {
    if (shape.closest('defs, marker, clipPath') || paintOpacity(shape, svg) < 0.98) continue;
    const id = shape.closest('[part]')?.getAttribute('part') ?? '';
    const bounds = shape.getBoundingClientRect();
    const ink = getComputedStyle(shape);
    if (shape.localName === 'text' && shape.textContent.trim()) {
      const x = bounds.left + bounds.width / 2;
      const y = bounds.top + bounds.height / 2;
      const panel = panels
        .slice()
        .reverse()
        .find(
          ({ bounds: box }) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
        );
      expect(paintRatio(context, ink.fill, panel?.fill ?? backdrop), id).toBeGreaterThanOrEqual(
        4.5,
      );
      textCount += 1;
    } else if (shape.localName === 'rect' && bounds.width > 0) {
      panels.push({ bounds, fill: ink.fill });
      if (/^(?:[ab]?b\d+|u)$/u.test(id))
        expect(paintRatio(context, ink.fill, backdrop), id).toBeGreaterThanOrEqual(3);
      if (id === 'cur')
        expect(paintRatio(context, ink.stroke, backdrop), id).toBeGreaterThanOrEqual(3);
    } else if (shape.localName === 'circle' || shape.localName === 'path') {
      expect(
        paintRatio(context, shape.localName === 'circle' ? ink.fill : ink.stroke, backdrop),
        id,
      ).toBeGreaterThanOrEqual(3);
    }
  }
  expect(textCount).toBeGreaterThan(0);
}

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
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 1;
          const context = canvas.getContext('2d', { willReadFrequently: true });
          if (!context) throw new Error('Unable to sample SVG paint');
          const scene = await mountCodeAi(example, parent);
          scene.motion = 'full';
          const profile = profiles[`./fixtures/references/${example.type}/card/profile.json`];
          if (!profile) throw new Error('Missing held frames');
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
            parent.removeAttribute('data-ki-contrast');
            parent.removeAttribute('data-ki-transparency');
            if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
            if (mode === 'reduced-transparency')
              parent.setAttribute('data-ki-transparency', 'reduce');
            for (const time of profile.times) {
              await scene.seek(time);
              const svg = scene.shadowRoot?.querySelector('svg');
              if (!svg) throw new Error('Missing rendered stage');
              checkStage(svg, context);
            }
          }
        });
      }
    }
  }
}
