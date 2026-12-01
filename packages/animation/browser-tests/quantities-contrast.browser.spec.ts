import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';
import { examples } from './quantities-examples.js';
import { mountQuantities, stageSvg } from './quantities-fixture.js';

const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });

function luminance(paint: string, backdrop: string, opacity: number): number {
  if (!context) throw new Error('Unable to sample SVG paint');
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.globalAlpha = opacity;
  context.fillStyle = paint;
  context.fillRect(0, 0, 1, 1);
  const bytes = context.getImageData(0, 0, 1, 1).data;
  const linear = (index: number) => {
    const channel = (bytes[index] ?? 0) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

function ratio(paint: string, backdrop: string, opacity: number): number {
  const a = luminance(paint, backdrop, opacity) + 0.05;
  const b = luminance(backdrop, backdrop, 1) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

afterEach(() => {
  document.body.replaceChildren();
});

for (const { id, define, input, profile } of examples) {
  for (const [install, stylesheet] of [
    ['full', base],
    ['compact', core + sceneCss],
  ] as const) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${id} ${install} ${theme} ${scheme} keeps held text and graphics over their contrast floors`, async () => {
          define();
          const styles = document.createElement('style');
          styles.textContent = stylesheet + material3;
          const parent = document.createElement('section');
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(styles, parent);
          const scene = await mountQuantities(`ki-scene-${id}`, input, parent);
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
            if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
            else parent.removeAttribute('data-ki-contrast');
            if (mode === 'reduced-transparency')
              parent.setAttribute('data-ki-transparency', 'reduce');
            else parent.removeAttribute('data-ki-transparency');
            for (const time of profile.times) {
              await scene.seek(time);
              const svg = stageSvg(scene);
              const backdrop = getComputedStyle(svg).backgroundColor;
              const viewport = svg.getBoundingClientRect();
              for (const node of svg.querySelectorAll<SVGGraphicsElement>(
                'text, circle, path, rect',
              )) {
                const owner = node.closest('[part]');
                if (!owner || node.closest('defs, marker')) continue;
                const ink = getComputedStyle(node);
                const opacity = Number(getComputedStyle(owner).opacity);
                const bounds = node.getBoundingClientRect();
                if (
                  opacity < 0.01 ||
                  bounds.right < viewport.left ||
                  bounds.left > viewport.right ||
                  bounds.bottom < viewport.top ||
                  bounds.top > viewport.bottom
                )
                  continue;
                const label = `${mode} ${String(time)} ${owner.getAttribute('part') ?? ''} ${node.localName}`;
                if (node.localName === 'text') {
                  const card = owner.querySelector('rect');
                  expect(
                    ratio(ink.fill, card ? getComputedStyle(card).fill : backdrop, opacity),
                    label,
                  ).toBeGreaterThanOrEqual(4.5);
                } else if (node.localName === 'path' && ink.stroke !== 'none') {
                  if (Number(ink.strokeOpacity) > 0.98 && ink.strokeDashoffset !== '1px')
                    expect(ratio(ink.stroke, backdrop, opacity), label).toBeGreaterThanOrEqual(3);
                } else if (
                  bounds.width > 0 &&
                  bounds.height > 0 &&
                  ink.fill !== 'none' &&
                  !owner.querySelector('text') &&
                  !owner.getAttribute('part')?.startsWith('city-')
                ) {
                  expect(ratio(ink.fill, backdrop, opacity), label).toBeGreaterThanOrEqual(3);
                }
              }
            }
          }
        });
      }
    }
  }
}
