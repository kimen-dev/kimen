import { afterEach, beforeAll, expect, it } from 'vitest';
import { defineAllComponents } from 'virtual:kimen-component-registrations';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
import { mountCompare, stageSvg, stylesheet } from './compare-fixture.js';
import { samples } from './compare-samples.js';

const profiles = import.meta.glob<{ times: number[] }>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/profile.json',
  { import: 'default', eager: true },
);

const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });

function luma(layers: readonly (readonly [string, number])[]): number {
  if (!context) throw new Error('Missing canvas sampling context');
  context.clearRect(0, 0, 1, 1);
  for (const [color, opacity] of layers) {
    context.globalAlpha = opacity;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }
  const bytes = context.getImageData(0, 0, 1, 1).data;
  const linear = (index: number) => {
    const c = (bytes[index] ?? 0) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

function effectiveOpacity(node: Element): number {
  let opacity = 1;
  let element: Element | null = node;
  while (element && element.localName !== 'svg') {
    opacity *= Number(getComputedStyle(element).opacity);
    element = element.parentElement;
  }
  return opacity;
}

function checkHeldFrame(svg: SVGSVGElement, witness: string, enhanced: boolean): void {
  const stage = getComputedStyle(svg).backgroundColor;
  for (const node of svg.querySelectorAll(
    'text, rect, circle, path[part], [part="ax"] > path, [part="co-line"] > path',
  )) {
    if (node.closest('defs, marker')) continue;
    const opacity = effectiveOpacity(node);
    if (opacity < 0.001) continue;
    const owner = node.closest('[part]');
    const part = owner?.getAttribute('part') ?? '';
    const style = getComputedStyle(node);
    const text = node.localName === 'text';
    const line = node.localName === 'path';
    const color = line ? style.stroke : style.fill;
    if (color === 'none' || (line && style.strokeDashoffset === '1px')) continue;
    if (
      !text &&
      node.localName === 'rect' &&
      ((node.parentElement?.localName === 'g' && node.parentElement.hasAttribute('part')) ||
        /^l\d+$/u.test(part) ||
        node.getAttribute('width') === '0')
    )
      continue;

    // Contrast for text on a badge, the moving subject or the lens uses the
    // surface that is visible behind those glyphs.
    const backing =
      text &&
      (owner?.querySelector<SVGElement>('rect') ??
        (part === 'bt' ? svg.querySelector<SVGElement>('[part="btn"]') : null) ??
        (/^i\d+$/u.test(part) ? svg.querySelector<SVGElement>('[part="lens"]') : null));
    const layers: [string, number][] = [[stage, 1]];
    if (backing) layers.push([getComputedStyle(backing).fill, effectiveOpacity(backing)]);
    const back = luma(layers);
    const ink = luma([...layers, [color, opacity]]);
    const ratio = (Math.max(ink, back) + 0.05) / (Math.min(ink, back) + 0.05);
    const neutralInk = /^var\(--_scene-ink(?:-muted|-subtle)?\)$/u.test(
      (node as SVGElement).style.fill,
    );
    const neutralBacking =
      !backing || /^var\(--_scene-node(?:-muted)?\)$/u.test(backing.style.fill);
    const minimum = text ? (enhanced && neutralInk && neutralBacking ? 6.99 : 4.49) : 2.99;
    expect(ratio, `${witness}, ${part}, ${node.textContent}`).toBeGreaterThanOrEqual(minimum);
  }
}

beforeAll(defineAllComponents);
afterEach(() => {
  document.body.replaceChildren();
});

for (const theme of ['onmars', 'material3']) {
  for (const scheme of ['light', 'dark']) {
    it(`${theme} ${scheme} keeps each Compare scene legible at its held cues`, async () => {
      stylesheet(base + material3);
      const wrapper = document.createElement('section');
      wrapper.setAttribute('data-ki-theme', theme);
      wrapper.setAttribute('data-ki-color-scheme', scheme);
      document.body.append(wrapper);

      for (const [path, sample] of samples) {
        const profile = profiles[`${path.slice(0, -'spec.json'.length)}profile.json`];
        if (!profile) throw new Error(`No held times for ${sample.type}`);
        const scene = await mountCompare(sample, wrapper);
        for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
          if (mode === 'more-contrast') wrapper.setAttribute('data-ki-contrast', 'more');
          else wrapper.removeAttribute('data-ki-contrast');
          if (mode === 'reduced-transparency')
            wrapper.setAttribute('data-ki-transparency', 'reduce');
          else wrapper.removeAttribute('data-ki-transparency');
          for (const time of profile.times) {
            await scene.seek(time);
            checkHeldFrame(
              stageSvg(scene),
              `${sample.type} ${mode} ${String(time)}s`,
              mode === 'more-contrast',
            );
          }
        }
        scene.remove();
      }
    }, 20_000);
  }
}
