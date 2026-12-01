import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import onmars from '../../tokens/dist/css/tokens.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import core from '../../tokens/dist/css/core.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';
import { defineCustomElements } from '../loader/index.js';
import { mountMechanism, paintStyles, type SceneInput, stageOf } from './mechanism-fixture.js';

const cases = Object.values(
  import.meta.glob<SceneInput>('./fixtures/references/*/card/spec.json', {
    import: 'default',
    eager: true,
  }),
);
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });
if (!context) throw new Error('Unable to sample SVG paint');

function luminance(paint: string, backdrop: string, opacity: number): number {
  if (!context) throw new Error('Unable to sample SVG paint');
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.globalAlpha = opacity;
  context.fillStyle = paint;
  context.fillRect(0, 0, 1, 1);
  const pixel = context.getImageData(0, 0, 1, 1).data;
  const linear = (index: number) => {
    const channel = (pixel[index] ?? 0) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

function ratio(paint: string, backdrop: string, opacity: number): number {
  const foreground = luminance(paint, backdrop, opacity) + 0.05;
  const background = luminance(backdrop, backdrop, 1) + 0.05;
  return Math.max(foreground, background) / Math.min(foreground, background);
}

function limitContrast(svg: SVGSVGElement) {
  for (const index of [1, 2]) {
    const marker = svg.querySelector(`[part="lim${String(index)}"]`);
    if (!marker) throw new Error('Missing limit marker');
    const ink = marker.querySelector('path:last-child') ?? marker;
    if (Number(getComputedStyle(ink).strokeOpacity) < 0.99) continue;
    const backing = marker.querySelector('path:first-child');
    if (!backing) throw new Error('Missing limit marker backing');
    const lineStyle = getComputedStyle(ink);
    const backingStyle = getComputedStyle(backing);
    const x = Number(ink.getAttribute('d')?.match(/^M([\d.]+)/u)?.[1]);
    expect(Number(backingStyle.strokeOpacity)).toBe(1);
    expect(Number.parseFloat(backingStyle.strokeWidth)).toBeGreaterThan(
      Number.parseFloat(lineStyle.strokeWidth),
    );
    expect(lineStyle.strokeDasharray).not.toBe('none');
    expect(ratio(lineStyle.stroke, backingStyle.stroke, 1)).toBeGreaterThanOrEqual(3);
    const bar = svg.querySelector(`[part="bar${String(index)}"]`);
    const track = svg.querySelector(`[part="tr${String(index)}"]`);
    if (!bar || !track) throw new Error('Missing limit marker neighbors');
    const barEnd = Number(bar.getAttribute('x')) + Number(bar.getAttribute('width'));
    const trackEnd = Number(track.getAttribute('x')) + Number(track.getAttribute('width'));
    expect(x).toBeLessThan(trackEnd);
    const neighbor = getComputedStyle(x <= barEnd ? bar : track).fill;
    expect(
      Math.max(ratio(lineStyle.stroke, neighbor, 1), ratio(backingStyle.stroke, neighbor, 1)),
    ).toBeGreaterThanOrEqual(3);
  }
}

function heldPaint(svg: SVGSVGElement) {
  const backing = getComputedStyle(svg).backgroundColor;
  for (const text of svg.querySelectorAll('text')) {
    if (
      !text.textContent ||
      Number(getComputedStyle(text.closest('[part]') ?? text).opacity) < 0.99
    )
      continue;
    const plate = text.closest('g[part]')?.querySelector('rect');
    const color = getComputedStyle(text).fill;
    expect(
      ratio(color, plate ? getComputedStyle(plate).fill : backing, 1),
      text.textContent,
    ).toBeGreaterThanOrEqual(4.5);
  }
  for (const graphic of svg.querySelectorAll(
    'path[part], rect[part], [part^="stream-"] circle, circle[part]',
  )) {
    const style = getComputedStyle(graphic);
    const part = graphic.closest('[part]') ?? graphic;
    // The muted track is a backing for the measured bar and limit, like a box fill.
    if (/^tr[12]$/u.test(part.getAttribute('part') ?? '')) continue;
    const alpha = Number(getComputedStyle(part).opacity);
    if (alpha < 0.99 || Number.parseFloat(style.strokeDashoffset) === 1) continue;
    const filled = style.fill !== 'none';
    const paint = filled ? style.fill : style.stroke;
    const paintOpacity = Number(filled ? style.fillOpacity : style.strokeOpacity) * alpha;
    if (paint === 'none' || paintOpacity === 0) continue;
    expect(
      ratio(paint, backing, paintOpacity),
      part.getAttribute('part') ?? '',
    ).toBeGreaterThanOrEqual(3);
  }
}

afterEach(() => {
  document.body.replaceChildren();
});

for (const [install, stylesheet] of [
  ['full', onmars],
  ['compact', core + sceneCss],
] as const) {
  for (const input of cases) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${input.type} meets the contrast floors in ${install} ${theme} ${scheme}`, async () => {
          paintStyles(stylesheet + material3);
          await defineCustomElements(window);
          const parent = document.createElement('section');
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(parent);
          const scene = await mountMechanism(input, { parent });
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
            parent.removeAttribute('data-ki-contrast');
            parent.removeAttribute('data-ki-transparency');
            if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
            if (mode === 'reduced-transparency')
              parent.setAttribute('data-ki-transparency', 'reduce');
            for (const index of input.say.keys()) {
              await scene.goToStep(index);
              const svg = stageOf(scene);
              heldPaint(svg);
              if (input.type === 'what-if') limitContrast(svg);
            }
          }
        });
      }
    }
  }
}
