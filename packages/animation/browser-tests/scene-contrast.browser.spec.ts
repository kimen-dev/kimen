import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { defineCustomElement as define0 } from '../dist/components/ki-scene-part-whole.js';
import { defineCustomElement as define1 } from '../dist/components/ki-scene-waterfall.js';
import { defineCustomElement as define2 } from '../dist/components/ki-scene-timeline.js';
import { defineCustomElement as define3 } from '../dist/components/ki-scene-trend.js';
import { defineCustomElement as define4 } from '../dist/components/ki-scene-exponential.js';
import { defineCustomElement as define5 } from '../dist/components/ki-scene-states.js';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { definition as definition0 } from '../src/scenes/part-whole.js';
import { definition as definition1 } from '../src/scenes/waterfall.js';
import { definition as definition2 } from '../src/scenes/timeline.js';
import { definition as definition3 } from '../src/scenes/trend.js';
import { definition as definition4 } from '../src/scenes/exponential.js';
import { definition as definition5 } from '../src/scenes/states.js';
import { stepEnd } from '../src/player/player-clock.js';
import { mountScene, painted, stageOf } from './compose-time-fixture.js';
import { examples } from './fixtures/compose-time.js';
import { Stage, type StageDefinition } from '../src/engine/stage.js';
import { sceneContrastLimit } from '../src/player/scene-contrast.js';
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

const scenes = [
  ['part-whole', definition0.descriptor, define0],
  ['waterfall', definition1.descriptor, define1],
  ['timeline', definition2.descriptor, define2],
  ['trend', definition3.descriptor, define3],
  ['exponential', definition4.descriptor, define4],
  ['states', definition5.descriptor, define5],
] as const;

const sampleTimes = [2.199, 3.899, 5.599, 7.399, 9.2];
const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });
if (!context) throw new Error('Unable to sample SVG paint');

beforeAll(() => {
  defineCustomElement();
  for (const [, , define] of scenes) define();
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
              '[part^="a"] > path, [part="rail"], [part="tk"] circle',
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
  scene.style.inlineSize = '640px';
  const svg = scene.shadowRoot?.querySelector('svg');
  if (!svg) throw new Error('Missing stage');
  const shaft = (id: string) => svg.querySelector(`[part="${id}"] path[marker-end]`);
  const first = shaft('a0');
  const second = shaft('a1');
  if (!first || !second) throw new Error('Missing arrows');
  const original = getComputedStyle(second).stroke;
  styles.textContent += 'ki-scene-process::part(a0) { --ki-scene-connector: rgb(20, 40, 60); }';
  expect(getComputedStyle(first).stroke).toBe('rgb(20, 40, 60)');
  expect(getComputedStyle(second).stroke).toBe(original);
  for (const [arrow, color] of [
    [first, 'rgb(20, 40, 60)'],
    [second, original],
  ] as const) {
    const id = arrow.getAttribute('marker-end')?.slice(5, -1) ?? '';
    expect(
      getComputedStyle(scene.shadowRoot?.getElementById(id)?.querySelector('path') ?? svg).fill,
    ).toBe(color);
  }
  const png = await commands.captureScenePng();
  const image = new Image();
  image.src = `data:image/png;base64,${png}`;
  await image.decode();
  const pixels = document.createElement('canvas');
  pixels.width = image.width;
  pixels.height = image.height;
  const raster = pixels.getContext('2d');
  const matrix = svg.getScreenCTM();
  if (!matrix || !raster) throw new Error('Missing rendered arrowhead pixels');
  raster.drawImage(image, 0, 0);
  const { left, top } = scene.getBoundingClientRect();
  for (const [tip, paint] of [
    [182, 'rgb(20, 40, 60)'],
    [336, original],
  ] as const) {
    // Inside the triangle, several authored units above the shaft.
    const { x, y } = new DOMPoint(tip - 7, 177).matrixTransform(matrix);
    context.globalAlpha = 1;
    context.fillStyle = paint;
    context.fillRect(0, 0, 1, 1);
    const expected = context.getImageData(0, 0, 1, 1).data;
    const painted = raster.getImageData(Math.floor(x - left), Math.floor(y - top), 2, 2).data;
    const sampled = Array.from({ length: 4 }, (_, i) =>
      Array.from(painted.slice(i * 4, i * 4 + 4)),
    );
    expect(sampled).toContainEqual(Array.from(expected));
  }
});

for (const theme of ['onmars', 'material3']) {
  for (const scheme of ['light', 'dark']) {
    it(`${theme} ${scheme} clamps held focus using each part's painted tone and overrides`, () => {
      const styles = document.createElement('style');
      styles.textContent = base + material3 + playerCss;
      const host = document.createElement('section');
      host.setAttribute('data-ki-theme', theme);
      host.setAttribute('data-ki-color-scheme', scheme);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('stage');
      host.append(svg);
      document.body.append(styles, host);
      const definition: StageDefinition<null> = {
        schedule: () => ({ duration: 2, steps: [[0, 'Hold']] }),
        build(stage) {
          stage.dot({ id: 'keep', x: 30, y: 30 });
          stage.dot({ id: 'mark', x: 60, y: 60 });
          stage.line({ id: 'connector', d: 'M90 90H120' });
          stage.text({ id: 'text', x: 150, y: 150, width: 120, size: 16, text: 'Focus' });
          stage.good(0, 'mark', { duration: 0 });
          stage.bad(0, 'text', { duration: 0 });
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
        contrastLimit: sceneContrastLimit(svg),
      });
      const connector = svg.querySelector<SVGElement>('[part="connector"]');
      if (!connector) throw new Error('Missing focused connector');
      for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
        host.removeAttribute('data-ki-contrast');
        host.removeAttribute('data-ki-transparency');
        if (mode === 'more-contrast') host.setAttribute('data-ki-contrast', 'more');
        if (mode === 'reduced-transparency') host.setAttribute('data-ki-transparency', 'reduce');
        const backdrop = getComputedStyle(svg).backgroundColor;
        // An override just above the floor requires more opacity than a strong default.
        const grey = Array.from({ length: 256 }, (_, i) => {
          const channel = String(i);
          return `rgb(${channel}, ${channel}, ${channel})`;
        })
          .filter((ink) => ratio(ink, backdrop) >= 3)
          .sort((a, b) => ratio(a, backdrop) - ratio(b, backdrop))[0];
        if (!grey) throw new Error('No near-threshold connector color');
        connector.style.setProperty('--ki-scene-connector', grey);
        stage.render(2);
        for (const [part, paint, min] of [
          ['mark', 'fill', 3],
          ['connector', 'stroke', 3],
          ['text', 'fill', 4.5],
        ] as const) {
          const owner = svg.querySelector(`[part="${part}"]`);
          if (!owner) throw new Error(`Missing focused part ${part}`);
          const ink = owner.querySelector('text') ?? owner;
          const alpha = Number(getComputedStyle(owner).opacity);
          const resolved = getComputedStyle(ink)[paint];
          expect(ratio(resolved, backdrop, alpha), `${mode} ${part}`).toBeGreaterThanOrEqual(min);
          if (part === 'connector') expect(resolved).toBe(grey);
          if (part === 'mark' && ratio(resolved, backdrop) > min + 0.1)
            expect(alpha).toBeLessThan(1);
        }
        expect(Number(getComputedStyle(svg.querySelector('[part="keep"]') ?? svg).opacity)).toBe(1);
      }
    });
  }
}

function textBackdrop(text: SVGTextElement, stage: SVGSVGElement): string {
  const part = text.closest('[part]')?.getAttribute('part') ?? '';
  const box = text.parentElement?.hasAttribute('part')
    ? text.parentElement.querySelector(':scope > rect')
    : null;
  const shape =
    box ??
    (part === 'era-t' && text.style.fill.includes('--_scene-on-ink')
      ? stage.querySelector('[part="era"]')
      : text.style.fill.includes('--_scene-on-ink') && /^p[0-4]$/u.test(part)
        ? stage.querySelector(`[part="s${part.slice(1)}"]`)
        : null);
  return getComputedStyle(shape ?? stage)[shape ? 'fill' : 'backgroundColor'];
}

for (const [id, descriptor] of scenes) {
  for (const [layer, css] of [
    ['full', base],
    ['compact', core + sceneCss],
  ] as const) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${id} ${layer} ${theme} ${scheme} keeps visible held frames over their contrast floors`, async () => {
          const style = document.createElement('style');
          style.textContent = css + material3;
          const parent = document.createElement('section');
          parent.setAttribute('data-ki-theme', theme);
          parent.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(style, parent);
          const input = examples[id].card;
          const scene = await mountScene(id, input, parent);
          const schedule = sceneSchedule(descriptor, input.data);
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
            if (mode === 'more-contrast') parent.setAttribute('data-ki-contrast', 'more');
            else parent.removeAttribute('data-ki-contrast');
            if (mode === 'reduced-transparency')
              parent.setAttribute('data-ki-transparency', 'reduce');
            else parent.removeAttribute('data-ki-transparency');
            for (const index of schedule.steps.keys()) {
              await scene.seek(stepEnd(schedule, index));
              const svg = stageOf(scene);
              const backdrop = getComputedStyle(svg).backgroundColor;
              for (const text of svg.querySelectorAll('text')) {
                const alpha = painted(text, svg);
                if (alpha <= 0) continue;
                expect(
                  ratio(getComputedStyle(text).fill, textBackdrop(text, svg), alpha),
                  `${mode} step ${String(index + 1)} ${text.textContent}`,
                ).toBeGreaterThanOrEqual(4.5);
              }
              for (const mark of svg.querySelectorAll<SVGElement>('path, circle, rect')) {
                if (
                  mark.closest('defs, marker') ||
                  (id !== 'states' &&
                    mark.parentElement?.hasAttribute('part') &&
                    mark.parentElement.querySelector(':scope > text'))
                )
                  continue;
                const ink = getComputedStyle(mark);
                const alpha = painted(mark, svg);
                const boundary = id === 'states' && mark.localName === 'rect';
                const color = boundary || mark.localName === 'path' ? ink.stroke : ink.fill;
                if (boundary && alpha > 0) expect(color).not.toBe('none');
                if (alpha <= 0 || color === 'none') continue;
                expect(
                  ratio(color, backdrop, alpha),
                  `${mode} step ${String(index + 1)} ${mark.closest('[part]')?.getAttribute('part') ?? ''}`,
                ).toBeGreaterThanOrEqual(3);
              }
            }
          }
        });
      }
    }
  }
}

it('uses a current-step boundary with 4.5:1 contrast on the selected button surface in more contrast', async () => {
  const styles = document.createElement('style');
  styles.textContent = base;
  const parent = document.createElement('section');
  parent.dataset['kiTheme'] = 'onmars';
  parent.dataset['kiColorScheme'] = 'light';
  parent.dataset['kiContrast'] = 'more';
  document.body.append(styles, parent);
  const scene = await mount(undefined, parent);
  parent.style.backgroundColor = 'var(--ki-surface-base)';
  const current = page.elementLocator(scene).getByRole('button', { name: 'Step 1', exact: true });
  await expect.element(current).toHaveAttribute('aria-current', 'step');
  const dot = getComputedStyle(current.element(), '::before');
  expect(Number.parseFloat(dot.inlineSize)).toBeGreaterThan(0);
  expect(
    ratio(dot.backgroundColor, getComputedStyle(parent).backgroundColor),
  ).toBeGreaterThanOrEqual(4.5);
});
