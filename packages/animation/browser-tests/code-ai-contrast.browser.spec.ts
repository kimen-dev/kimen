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

type Mode = 'standard' | 'more-contrast' | 'reduced-transparency';

function sample(
  context: CanvasRenderingContext2D,
  paint: string,
  backdrop = 'transparent',
  opacity = 1,
) {
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.globalAlpha = opacity;
  context.fillStyle = paint;
  context.fillRect(0, 0, 1, 1);
  return context.getImageData(0, 0, 1, 1).data;
}

function contrast(front: Uint8ClampedArray, back: Uint8ClampedArray): number {
  const values = [front, back].map((bytes) => {
    const linear = (index: number) => {
      const channel = (bytes[index] ?? 0) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
  });
  const [ink = 0, background = 0] = values;
  return (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05);
}

function composite(
  context: CanvasRenderingContext2D,
  paint: string,
  behind: string,
  alpha: number,
) {
  const [r, g, b, a = 0] = sample(context, paint, behind, alpha);
  return `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${String(a / 255)})`;
}

function checkStage(
  svg: SVGSVGElement,
  context: CanvasRenderingContext2D,
  mode: Mode,
): Set<string> {
  const backdrop = getComputedStyle(svg).backgroundColor;
  const accentSoft = getComputedStyle(svg).getPropertyValue('--_scene-accent-soft').trim();
  const letterAccent = getComputedStyle(svg).getPropertyValue('--_scene-accent-text').trim();
  const mark = getComputedStyle(svg).getPropertyValue('--_scene-mark').trim();
  const enhanced = mode === 'more-contrast';
  const surfaces: { bounds: DOMRect; background: string; tone: boolean }[] = [];
  if (mode !== 'standard') expect(sample(context, backdrop)[3]).toBe(255);
  const tested = new Set<string>();
  for (const shape of svg.querySelectorAll('rect, text, circle, path')) {
    if (shape.closest('defs, marker, clipPath')) continue;
    const alpha = paintOpacity(shape, svg);
    const ink = getComputedStyle(shape);
    if (!alpha || ink.visibility === 'hidden') continue;
    const id = shape.closest('[part]')?.getAttribute('part') ?? '';
    const bounds = shape.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const panel = surfaces
      .slice()
      .reverse()
      .find(
        ({ bounds: box }) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
      );
    const behind = panel?.background ?? backdrop;
    const check = (paint: string, opacity: number, minimum: number, background = behind) => {
      expect(
        contrast(sample(context, paint, background, opacity), sample(context, background)),
        `${mode} ${id} ${shape.localName}`,
      ).toBeGreaterThanOrEqual(minimum);
      tested.add(id);
    };
    if (shape.localName === 'text' && shape.textContent.trim()) {
      if (!bounds.width || !bounds.height) continue;
      const accent = sample(context, letterAccent);
      const tonedInk = sample(context, ink.fill).every((value, i) => value === accent[i]);
      check(
        ink.fill,
        alpha * Number(ink.fillOpacity),
        enhanced && !panel?.tone && !tonedInk ? 7 : 4.5,
      );
    } else if (shape.localName === 'rect' && bounds.width > 0 && bounds.height > 0) {
      const opacity = alpha * Number(ink.fillOpacity);
      if (mode !== 'standard')
        expect(sample(context, ink.fill, 'transparent', opacity)[3], id).toBe(255);
      if (/^(?:[ab]?b\d+|u)$/u.test(id)) check(ink.fill, opacity, 3);
      if (id === 'cur') check(ink.stroke, alpha * Number(ink.strokeOpacity), 3);
      const fill = sample(context, ink.fill);
      const tone = [accentSoft, mark].some((role) => {
        const color = sample(context, role);
        return fill.every((value, index) => value === color[index]);
      });
      surfaces.push({ bounds, background: composite(context, ink.fill, behind, opacity), tone });
    } else if (shape.localName === 'circle' && ink.fill !== 'none') {
      check(ink.fill, alpha * Number(ink.fillOpacity), 3);
    } else if (
      shape.localName === 'path' &&
      ink.stroke !== 'none' &&
      (bounds.width || bounds.height)
    ) {
      check(ink.stroke, alpha * Number(ink.strokeOpacity), enhanced ? 4.5 : 3);
    }
  }
  expect(tested.size).toBeGreaterThan(0);
  return tested;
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
              const svg = scene.shadowRoot?.querySelector('svg');
              if (!svg) throw new Error('Missing rendered stage');
              const painted = checkStage(svg, context, mode);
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
