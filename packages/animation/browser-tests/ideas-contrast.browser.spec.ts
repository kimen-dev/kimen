import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineCustomElement as analogy } from '../dist/components/ki-scene-analogy.js';
import { defineCustomElement as checklist } from '../dist/components/ki-scene-checklist.js';
import { defineCustomElement as keyPhrase } from '../dist/components/ki-scene-key-phrase.js';
import { defineCustomElement as ladder } from '../dist/components/ki-scene-ladder.js';
import { defineCustomElement as mythFact } from '../dist/components/ki-scene-myth-fact.js';
import { defineCustomElement as questionAnswer } from '../dist/components/ki-scene-question-answer.js';
import { defineCustomElement as term } from '../dist/components/ki-scene-term.js';
import analogyInput from './fixtures/references/analogy/three-pairs/spec.json';
import checklistInput from './fixtures/references/checklist/four-items/spec.json';
import phraseInput from './fixtures/references/key-phrase/phrase/spec.json';
import ladderInput from './fixtures/references/ladder/three-rungs/spec.json';
import mythInput from './fixtures/references/myth-fact/two-lines/spec.json';
import questionInput from './fixtures/references/question-answer/two-lines/spec.json';
import termInput from './fixtures/references/term/three-examples/spec.json';
import { changed, holdFrame, settleFrame } from './fixture.js';
import { mountIdea, stageSvg, stylesheet, visibleOpacity } from './ideas-fixture.js';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';

const scenes = [
  analogyInput,
  checklistInput,
  phraseInput,
  ladderInput,
  mythInput,
  questionInput,
  termInput,
];
beforeAll(() => {
  [analogy, checklist, keyPhrase, ladder, mythFact, questionAnswer, term].forEach((define) => {
    define();
  });
});
afterEach(() => {
  document.body.replaceChildren();
});

const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });

function luminance(paint: string, backdrop: string, fill: string, opacity: number): number {
  if (!context) throw new Error('Unable to sample SVG paint');
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  for (const [color, alpha] of [
    [backdrop, 1],
    [fill, 1],
    [paint, opacity],
  ] as const) {
    if (color === 'none') continue;
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }
  const bytes = context.getImageData(0, 0, 1, 1).data;
  const linear = (index: number) => {
    const channel = (bytes[index] ?? 0) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

function checkInk(svg: SVGSVGElement, scene: string, mode: string): void {
  const backdrop = getComputedStyle(svg).backgroundColor;
  const covers = (rect: SVGRectElement, node: SVGGraphicsElement) => {
    const box = rect.getBBox();
    const text = node.getBBox();
    return (
      text.x >= box.x &&
      text.x + text.width <= box.x + box.width &&
      text.y >= box.y &&
      text.y + text.height <= box.y + box.height
    );
  };
  const rects = [...svg.querySelectorAll('rect')]
    .filter((node) => !node.closest('defs') && visibleOpacity(node, svg) > 0)
    .reverse();
  for (const node of svg.querySelectorAll<SVGGraphicsElement>('text, tspan, circle, path, rect')) {
    if (node.closest('defs, marker')) continue;
    const opacity = visibleOpacity(node, svg);
    if (opacity <= 0) continue;
    const css = getComputedStyle(node);
    const isText = node.localName === 'text' || node.localName === 'tspan';
    const ink = node.localName === 'path' ? css.stroke : css.fill;
    if (ink === 'none') continue;
    if (node.localName === 'path' && Number.parseFloat(css.strokeDashoffset) >= 1) continue;
    if (node.localName === 'rect' && node.parentElement?.querySelector('text')) continue;
    // A card face and the scatter frame back their text even when the writer registers separate parts.
    const backing = rects.find(
      (rect) =>
        rect !== node &&
        covers(rect, node) &&
        (rect.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    );
    const fill = backing ? getComputedStyle(backing).fill : 'none';
    const a = luminance(ink, backdrop, fill, opacity);
    const b = luminance('none', backdrop, fill, 1);
    const label = node.closest('[part]')?.getAttribute('part') ?? node.localName;
    if (node.localName === 'rect' && css.stroke !== 'none') continue;
    expect(
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      `${scene} ${mode} ${label}`,
    ).toBeGreaterThanOrEqual(isText ? 4.5 : 3);
  }
}

for (const [install, css] of [
  ['full', base],
  ['compact', core + sceneCss],
] as const) {
  for (const theme of ['onmars', 'material3']) {
    for (const scheme of ['light', 'dark']) {
      it(`${install} ${theme} ${scheme} keeps each held scene over the contrast floors`, async () => {
        stylesheet(css + material3);
        const section = document.createElement('section');
        section.setAttribute('data-ki-theme', theme);
        section.setAttribute('data-ki-color-scheme', scheme);
        document.body.append(section);
        for (const spec of scenes) {
          const scene = await mountIdea(spec, 'reduced', section);
          for (const mode of ['standard', 'more-contrast', 'reduced-transparency']) {
            section.removeAttribute('data-ki-contrast');
            section.removeAttribute('data-ki-transparency');
            if (mode === 'more-contrast') section.setAttribute('data-ki-contrast', 'more');
            if (mode === 'reduced-transparency')
              section.setAttribute('data-ki-transparency', 'reduce');
            // Flush theme observation before asking the player to repaint its held step.
            await Promise.resolve();
            for (const [index] of spec.say.entries()) {
              await scene.goToStep(index);
              await holdFrame(scene);
              checkInk(stageSvg(scene), spec.type, mode);
            }
          }
          scene.remove();
        }
      }, 10000);
    }
  }
}

it('repaints a paused dimmed claim on live scheme and contrast changes', async () => {
  stylesheet(base);
  const scope = document.createElement('section');
  scope.setAttribute('data-ki-theme', 'onmars');
  scope.setAttribute('data-ki-color-scheme', 'dark');
  document.body.append(scope);
  const scene = await mountIdea(mythInput, 'reduced', scope);
  await scene.goToStep(1);
  await holdFrame(scene);
  const claim = () => {
    const svg = stageSvg(scene);
    const node = svg.querySelector('[part="m1"] text');
    if (!node) throw new Error('Missing dimmed claim');
    const backdrop = getComputedStyle(svg).backgroundColor;
    const alpha = visibleOpacity(node, svg);
    const a = luminance(getComputedStyle(node).fill, backdrop, 'none', alpha);
    const b = luminance('none', backdrop, 'none', 1);
    return { alpha, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  };

  const dark = claim();
  expect(dark.alpha).toBeLessThan(1);
  expect(dark.ratio).toBeGreaterThanOrEqual(4.5);

  scope.setAttribute('data-ki-color-scheme', 'light');
  await changed(() => claim().alpha !== dark.alpha);
  await settleFrame(scene);
  const light = claim();
  expect(light.ratio).toBeGreaterThanOrEqual(4.5);

  scope.setAttribute('data-ki-contrast', 'more');
  await changed(() => claim().ratio >= 7);
  await settleFrame(scene);
  expect(claim().alpha).toBeGreaterThan(light.alpha);
  expect(scene.shadowRoot?.querySelector('[part="caption"]')?.textContent).toBe(mythInput.say[1]);
});
