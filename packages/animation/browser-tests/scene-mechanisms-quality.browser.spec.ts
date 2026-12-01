import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import { expectAccessible } from '../../elements/browser-tests/axe.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token fixture.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token fixture.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token fixture.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { stepEnd } from '../src/player/player-clock.js';
import { mountScene, stage, stylesheet, tokenCss } from './mechanisms-browser.js';
import { cases } from './mechanisms-cases.js';

afterEach(() => {
  document.body.replaceChildren();
});

const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });

function luminance(paint: string, backdrop: string, opacity: number): number {
  if (!context) throw new Error('Missing canvas color sampler');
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
  const bg = luminance(backdrop, backdrop, 1);
  const fg = luminance(paint, backdrop, opacity);
  return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
}

function visibleOpacity(node: Element, root: Element): number {
  let opacity = 1;
  for (
    let current: Element | null = node;
    current && current !== root;
    current = current.parentElement
  ) {
    opacity *= Number(getComputedStyle(current).opacity);
  }
  return opacity;
}

function stageTextContrast(text: Element, svg: SVGSVGElement): number {
  const surface = getComputedStyle(svg).backgroundColor;
  const shape = text.closest('[part]')?.querySelector('rect, polygon');
  const opacity = visibleOpacity(text, svg);
  // A focused composite's alpha applies to both the node and its label.
  const bg = luminance(shape ? getComputedStyle(shape).fill : surface, surface, opacity);
  const fg = luminance(getComputedStyle(text).fill, surface, opacity);
  return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
}

function checkContrast(svg: SVGSVGElement, witness: string): void {
  const stageFill = getComputedStyle(svg).backgroundColor;
  for (const mark of svg.querySelectorAll('path, rect, polygon, circle, text')) {
    const part = mark.closest('[part]');
    if (!part || mark.closest('defs')) continue;
    const opacity = visibleOpacity(mark, svg);
    if (!opacity) continue;
    const style = getComputedStyle(mark);
    const description = `${witness}, ${part.getAttribute('part') ?? ''}: ${mark.textContent}`;
    if (mark.localName === 'text') {
      expect(stageTextContrast(mark, svg), description).toBeGreaterThanOrEqual(4.5);
    } else if (mark.localName === 'path' && style.stroke !== 'none') {
      if (Number(style.strokeDashoffset.replace(/px$/u, '')) >= 1) continue;
      const strokeOpacity = Number(style.strokeOpacity);
      if (strokeOpacity)
        expect(
          ratio(style.stroke, stageFill, opacity * strokeOpacity),
          description,
        ).toBeGreaterThanOrEqual(3);
    } else if (
      style.fill !== 'none' &&
      (mark.localName === 'circle' || mark === part || mark.closest('marker'))
    ) {
      expect(ratio(style.fill, stageFill, opacity), description).toBeGreaterThanOrEqual(3);
    }
  }
}

for (const { descriptor, define, input } of cases) {
  describe(descriptor.name, () => {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        for (const [install, css] of [
          ['full', tokenCss],
          ['compact', core + sceneCss],
        ] as const) {
          it(`${install} ${theme} ${scheme} keeps held paint above the contrast floors`, async () => {
            define();
            stylesheet(css + material3);
            const parent = document.createElement('main');
            parent.setAttribute('data-ki-theme', theme);
            parent.setAttribute('data-ki-color-scheme', scheme);
            document.body.append(parent);
            const scene = await mountScene(descriptor.id, input, parent);
            const schedule = sceneSchedule(descriptor, input.data);
            for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
              parent.removeAttribute('data-ki-contrast');
              parent.removeAttribute('data-ki-transparency');
              if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
              if (mode === 'reduced-transparency')
                parent.setAttribute('data-ki-transparency', 'reduce');
              for (const [index] of schedule.steps.entries()) {
                await scene.seek(stepEnd(schedule, index));
                checkContrast(stage(scene), `${mode}, step ${String(index + 1)}`);
              }
            }
          });
        }
        it(`${theme} ${scheme} passes the accessibility scan with playback controls`, async () => {
          // The card places the full caption on the page surface under the stage.
          // The default 414 px viewport can clip this fixed 640 px fixture and its backing.
          await page.viewport(800, 640);
          define();
          stylesheet(tokenCss + material3);
          const parent = document.createElement('main');
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          parent.style.backgroundColor = 'var(--ki-surface-base)';
          document.body.append(parent);
          const scene = await mountScene(descriptor.id, input, parent, 'reduced');
          await scene.seek(sceneSchedule(descriptor, input.data).duration);
          const caption = scene.shadowRoot?.querySelector('[part="caption"]');
          if (!caption) throw new Error('Missing caption');
          const backing = parent.getBoundingClientRect();
          expect(caption.getBoundingClientRect().right).toBeLessThanOrEqual(backing.right);
          const text = document.createRange();
          text.selectNodeContents(caption);
          const lines = [...text.getClientRects()];
          expect(lines.length).toBeGreaterThan(0);
          for (const line of lines) {
            expect(line.left).toBeGreaterThanOrEqual(backing.left);
            expect(line.right).toBeLessThanOrEqual(backing.right);
            expect(line.top).toBeGreaterThanOrEqual(backing.top);
            expect(line.bottom).toBeLessThanOrEqual(backing.bottom);
          }
          expect(
            ratio(getComputedStyle(caption).color, getComputedStyle(parent).backgroundColor, 1),
          ).toBeGreaterThanOrEqual(4.5);
          const svg = stage(scene);
          await expectAccessible(parent, {
            verifySvgTextContrast: (text) =>
              svg.contains(text) && stageTextContrast(text, svg) >= 4.5,
          });
        });
      }
    }
  });
}
