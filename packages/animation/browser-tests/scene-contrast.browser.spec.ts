import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { Stage, type StageDefinition } from '../src/engine/stage.js';
import { sceneContrastLimits } from '../src/player/scene-contrast.js';
import playerCss from '../src/player/scene.css?raw';
import { mount } from './fixture.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';

const sampleTimes = [2.199, 3.899, 5.599, 7.399, 9.2];
const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });
if (!context) throw new Error('Unable to sample SVG paint');

beforeAll(() => {
  defineCustomElement();
});
afterEach(() => {
  document.body.replaceChildren();
});

function luminance(paint: string, backdrop: string, opacity = 1): number {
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

function ratio(paint: string, backdrop: string, opacity = 1): number {
  const values = [luminance(paint, backdrop, opacity), luminance(backdrop, backdrop)].sort(
    (a, b) => b - a,
  );
  return ((values[0] ?? 0) + 0.05) / ((values[1] ?? 0) + 0.05);
}

for (const [install, stylesheet] of [
  ['full', base],
  ['compact', core + sceneCss],
] as const) {
  for (const theme of ['onmars', 'material3']) {
    for (const scheme of ['light', 'dark']) {
      it(`${install} ${theme} ${scheme} keeps held text and graphics over their contrast floors`, async () => {
        const styles = document.createElement('style');
        styles.textContent = stylesheet + material3;
        const parent = document.createElement('section');
        parent.setAttribute('data-ki-theme', theme);
        parent.setAttribute('data-ki-color-scheme', scheme);
        document.body.append(styles, parent);
        const scene = await mount(undefined, parent);
        for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
          parent.toggleAttribute('data-ki-contrast', mode === 'more-contrast');
          if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
          parent.toggleAttribute('data-ki-transparency', mode === 'reduced-transparency');
          if (mode === 'reduced-transparency')
            parent.setAttribute('data-ki-transparency', 'reduce');
          for (const time of sampleTimes) {
            await scene.seek(time);
            const svg = scene.shadowRoot?.querySelector('svg');
            if (!svg) throw new Error('Missing stage');
            const backdrop = getComputedStyle(svg).backgroundColor;
            for (const text of svg.querySelectorAll('text')) {
              const box = text.closest('[part^="b"]')?.querySelector('rect');
              const fill = box ? getComputedStyle(box).fill : backdrop;
              expect(
                ratio(getComputedStyle(text).fill, fill),
                `${mode} ${String(time)} ${text.textContent}`,
              ).toBeGreaterThanOrEqual(4.5);
            }
            for (const mark of svg.querySelectorAll(
              '[part^="a"], [part="rail"], [part="tk"] circle',
            )) {
              const ink = getComputedStyle(mark);
              expect(
                ratio(mark.localName === 'circle' ? ink.fill : ink.stroke, backdrop),
              ).toBeGreaterThanOrEqual(3);
            }
          }
        }
      });
    }
  }
}

it('repaints one connector and its marker from the same part override', async () => {
  const styles = document.createElement('style');
  styles.textContent = base;
  document.body.append(styles);
  const scene = await mount();
  await scene.seek(2.199);
  const first = scene.shadowRoot?.querySelector('[part="a0"]');
  const second = scene.shadowRoot?.querySelector('[part="a1"]');
  if (!first || !second) throw new Error('Missing arrows');
  const original = getComputedStyle(second).stroke;
  styles.textContent += 'ki-scene-process::part(a0) { --ki-scene-connector: rgb(20, 40, 60); }';
  expect(getComputedStyle(first).stroke).toBe('rgb(20, 40, 60)');
  expect(getComputedStyle(second).stroke).toBe(original);
  const id = first.getAttribute('marker-end')?.slice(5, -1) ?? '';
  const marker = scene.shadowRoot?.getElementById(id);
  expect(marker?.querySelector('path')?.style.fill).toBe('context-stroke');
});

it('sustained focus dims marks and connectors within their own rendered contrast floor', () => {
  const styles = document.createElement('style');
  styles.textContent = base + material3 + playerCss;
  const host = document.createElement('section');
  host.setAttribute('data-ki-theme', 'material3');
  host.setAttribute('data-ki-color-scheme', 'dark');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('stage');
  host.append(svg);
  document.body.append(styles, host);
  const contrastLimits = sceneContrastLimits(svg);
  const definition: StageDefinition<null> = {
    schedule: () => ({ duration: 2, steps: [[0, 'Hold']] }),
    build(stage) {
      stage.dot({ id: 'keep', x: 30, y: 30 });
      stage.dot({ id: 'mark', x: 60, y: 60 });
      stage.line({ id: 'connector', d: 'M90 90H120' });
      stage.text({ id: 'text', x: 150, y: 150, width: 120, size: 16, text: 'Focus' });
      stage.focus(0, 'keep', { duration: 0 });
    },
  };
  const stage = new Stage(svg, definition, null, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 0,
    ease: (progress) => progress,
    measureText: (text) => ({ width: text.length * 8, lineHeight: 18 }),
    dim: 0.72,
    contrastLimits,
  });
  stage.render(2);
  const backdrop = getComputedStyle(svg).backgroundColor;
  for (const [part, paint, min] of [
    ['mark', 'fill', 3],
    ['connector', 'stroke', 3],
    ['text', 'fill', 4.5],
  ] as const) {
    const owner = svg.querySelector(`[part="${part}"]`);
    if (!owner) throw new Error(`Missing focused part ${part}`);
    const ink = owner.querySelector('text') ?? owner;
    const alpha = Number(getComputedStyle(owner).opacity);
    expect(alpha).toBeCloseTo(Math.max(0.28, contrastLimits[part]), 5);
    expect(ratio(getComputedStyle(ink)[paint], backdrop, alpha)).toBeGreaterThanOrEqual(min);
  }
  expect(Number(getComputedStyle(svg.querySelector('[part="keep"]') ?? svg).opacity)).toBe(1);
});
