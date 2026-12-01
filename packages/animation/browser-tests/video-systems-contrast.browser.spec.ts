import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import core from '../../tokens/dist/css/core.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import material3 from '../../tokens/dist/css/tokens.material3.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import sceneCss from '../../tokens/dist/css/ki-scene.css?raw';
import { videoScenes } from './video-systems-cases.js';
import {
  mountVideoScene,
  paintStyles,
  stageSvg,
  svgPart,
  textDrawing,
} from './video-systems-fixture.js';

type Pair = readonly [selector: string, ink: 'fill' | 'stroke', backingPart?: string];

const textBackings: Record<string, Readonly<Record<string, string>>> = {
  'lower-third': { nt: 'nb', rt: 'rb', note: 'backdrop' },
  'ui-walkthrough': {
    m0: 'sidebar',
    m1: 'sidebar',
    m2: 'sel',
    h1: 'win',
    h2: 'win',
    row: 'win',
    ok: 'win',
  },
};

const essentialMarks: Record<string, readonly Pair[]> = {
  'title-card': [['[part="r"]', 'stroke']],
  'lower-third': [['[part="bar"]', 'fill', 'backdrop']],
  'ui-walkthrough': [
    ['[part="cur"]', 'fill', 'win'],
    ['[part="trk"]', 'fill', 'win'],
    ['[part="kn"]', 'fill', 'trk'],
  ],
  agents: [
    ['[part="sim"] circle', 'fill', 'enclosure'],
    ['[part^="lgd"] circle', 'fill'],
    ['[part="axes"], [part="curve"]', 'stroke'],
  ],
  sampling: [
    ['[part="pegs"] circle, [part="balls"] circle', 'fill'],
    ['[part="pegs"] path, [part="bell"]', 'stroke'],
  ],
};

const canvas = document.createElement('canvas');
canvas.width = 1;
canvas.height = 1;
const context = canvas.getContext('2d', { willReadFrequently: true });

function composite(paint: string, backdrop: string, opacity: number): Uint8ClampedArray {
  if (!context) throw new Error('Unable to sample SVG paint');
  context.clearRect(0, 0, 1, 1);
  context.globalAlpha = 1;
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.globalAlpha = opacity;
  context.fillStyle = paint;
  context.fillRect(0, 0, 1, 1);
  return context.getImageData(0, 0, 1, 1).data;
}

function luminance(paint: string, backdrop: string, opacity: number): number {
  const bytes = composite(paint, backdrop, opacity);
  const linear = (index: number) => {
    const channel = (bytes[index] ?? 0) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

function visibility(element: Element, stage: SVGSVGElement): number {
  let opacity = 1;
  let current: Element | null = element;
  while (current && current !== stage) {
    const style = getComputedStyle(current);
    const clipId = /#([^"')]+)/u.exec(style.clipPath)?.[1];
    if (clipId && stage.querySelector(`[id="${clipId}"] rect`)?.getAttribute('width') === '0')
      return 0;
    opacity *= Number(style.opacity);
    current = current.parentElement;
  }
  return opacity;
}

function checkHeldFrame(svg: SVGSVGElement, scene: string, context: string): void {
  const surface = getComputedStyle(svg).backgroundColor;
  const backdrop = (id?: string, under = surface) => {
    const part = id && svg.querySelector(`[part="${id}"]`);
    if (!part || !visibility(part, svg)) return under;
    const fill = getComputedStyle(part.querySelector('rect') ?? part).fill;
    const [red, green, blue] = composite(fill, under, visibility(part, svg));
    return `rgb(${String(red)}, ${String(green)}, ${String(blue)})`;
  };
  const measure = (node: Element, prop: Pair[1], background: string, minimum: number) => {
    const opacity = visibility(node, svg);
    const style = getComputedStyle(node);
    if (
      !opacity ||
      node.getAttribute('height') === '0' ||
      (node.getAttribute('pathLength') === '1' && Number.parseFloat(style.strokeDashoffset) === 1)
    )
      return;
    if (
      node.localName === 'text' &&
      [...node.querySelectorAll('tspan')].length &&
      [...node.querySelectorAll('tspan')].every((span) => span.getAttribute('opacity') === '0')
    )
      return;
    const a = luminance(style[prop], background, opacity);
    const b = luminance(background, background, 1);
    const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const part = node.closest('[part]')?.getAttribute('part') ?? node.localName;
    expect(contrast, `${context} ${part}`).toBeGreaterThanOrEqual(minimum);
  };
  for (const text of svg.querySelectorAll('text')) {
    const part = text.closest('[part]')?.getAttribute('part') ?? '';
    const under = scene === 'ui-walkthrough' && part === 'm2' ? backdrop('sidebar') : surface;
    measure(text, 'fill', backdrop(textBackings[scene]?.[part], under), 4.5);
  }
  if (scene === 'lower-third') {
    const note = textDrawing(svg, 'note').getBBox();
    const speaker = svgPart(svg, 'speaker').getBBox();
    expect(note.x, `${context} source note clears the silhouette`).toBeGreaterThan(
      speaker.x + speaker.width + 1,
    );
  }
  if (scene === 'agents') {
    for (const glyph of svg.querySelectorAll(
      '[part="sim"] circle + path, [part^="lgd"] circle + path',
    )) {
      if (!glyph.getAttribute('d')) continue;
      const disk = glyph.previousElementSibling;
      if (!disk) throw new Error('Missing agent glyph backing');
      measure(glyph, 'stroke', getComputedStyle(disk).fill, 3);
    }
  }
  for (const [selector, prop, backing] of essentialMarks[scene] ?? []) {
    const marks = [...svg.querySelectorAll(selector)];
    expect(marks.length, `${context} ${selector}`).toBeGreaterThan(0);
    marks.forEach((mark) => {
      measure(mark, prop, backdrop(backing), 3);
    });
  }
}

for (const { define, input, profile } of videoScenes) {
  for (const [install, stylesheet] of [
    ['full', base],
    ['compact', core + sceneCss],
  ] as const) {
    for (const theme of ['onmars', 'material3']) {
      for (const scheme of ['light', 'dark']) {
        it(`${input.type} · ${install} ${theme} ${scheme} keeps held-frame contrast`, async () => {
          define();
          const styles = paintStyles(stylesheet + material3);
          const host = document.createElement('section');
          host.setAttribute('data-ki-theme', theme);
          host.setAttribute('data-ki-color-scheme', scheme);
          document.body.append(host);
          try {
            const scene = await mountVideoScene(input, host);
            for (const [contrast, transparency] of [
              ['standard', 'standard'],
              ['more', 'standard'],
              ['standard', 'reduce'],
              ['more', 'reduce'],
            ]) {
              host.setAttribute('data-ki-contrast', contrast ?? 'standard');
              host.setAttribute('data-ki-transparency', transparency ?? 'standard');
              for (const time of 'productionTimes' in profile
                ? profile.productionTimes
                : profile.times) {
                await scene.seek(time);
                checkHeldFrame(
                  stageSvg(scene),
                  input.type,
                  `${contrast ?? ''}/${transparency ?? ''} @ ${String(time)}s`,
                );
              }
              if (input.type === 'lower-third' && input.data && typeof input.data === 'object') {
                const note = 'W'.repeat(60);
                scene.spec = JSON.stringify({ ...input, data: { ...input.data, note } });
                await scene.seek(5.799);
                const svg = stageSvg(scene);
                expect(svgPart(svg, 'note').querySelector('title')?.textContent).toBe(note);
                checkHeldFrame(
                  svg,
                  input.type,
                  `${contrast ?? ''}/${transparency ?? ''} with long note`,
                );
                scene.spec = JSON.stringify(input);
              }
            }
          } finally {
            styles.remove();
            host.remove();
          }
        });
      }
    }
  }
}
