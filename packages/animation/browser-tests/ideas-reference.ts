import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { type IdeaSpec, mountIdea, stageSvg, stylesheet, visibleOpacity } from './ideas-fixture.js';
import { referencePaintSyntax } from './reference-paint-syntax.js';

type Properties = Readonly<Record<string, string>>;

interface Span {
  readonly text: string;
  readonly paint: Properties;
}

interface Paint {
  readonly part: string;
  readonly kind: string;
  readonly geometry: Properties;
  readonly transform: readonly number[];
  readonly effects: readonly {
    readonly opacity: number;
    readonly clip?: { readonly shapes: readonly { readonly geometry: Properties }[] };
  }[];
  readonly paint: Properties;
  readonly text?: string;
  readonly spans?: readonly Span[];
  readonly marker?: { readonly shapes: readonly { readonly paint: Properties }[] };
}

function spanWord({ text }: Span): string {
  return text.trim().replace(/[.!?]$/u, '');
}

const capturedPaint = import.meta.glob<Paint[]>('./fixtures/references/*/*/captured/step-*.json', {
  import: 'default',
  eager: true,
});
const capturedSvg = import.meta.glob<string>('./fixtures/references/*/*/captured/step-*.svg', {
  import: 'default',
  query: '?raw',
  eager: true,
});

const svgNS = 'http://www.w3.org/2000/svg';
const capturedRoles: Properties = {
  'rgb(24 22 19)': 'ink',
  'rgb(94 89 83)': 'ink-muted',
  'rgb(107 102 95)': 'ink-muted',
  'rgb(134 130 123)': 'connector',
  'rgb(66 64 61)': 'mark',
  'rgb(255 255 255)': 'node',
  'rgb(243 240 235)': 'node-muted',
  'rgba(24 22 19 0.16)': 'border',
  'rgb(173 65 28)': 'accent-text',
  'rgb(188 76 38)': 'accent',
  'rgb(255 235 229)': 'accent-soft',
  'rgb(239 78 105)': 'negative',
  'rgb(255 235 236)': 'negative-soft',
  'rgb(227 246 226)': 'positive-soft',
  'rgb(64 155 63)': 'positive',
};

const opacity = (record: Paint) =>
  record.effects.reduce((alpha, effect) => alpha * effect.opacity, 1);

function visible(record: Paint): boolean {
  const { kind, geometry, paint, transform } = record;
  if (paint['visibility'] !== 'visible' || opacity(record) === 0) return false;
  if (transform[0] === 0 && transform[1] === 0) return false;
  if (transform[2] === 0 && transform[3] === 0) return false;
  if (
    kind === 'path' &&
    paint['fill'] === 'none' &&
    Number(paint['stroke-opacity']) === 0 &&
    paint['stroke-opacity'] !== undefined
  )
    return false;
  if (kind === 'rect' && (Number(geometry['width']) <= 0 || Number(geometry['height']) <= 0))
    return false;
  if (
    kind === 'path' &&
    geometry['pathLength'] === '1' &&
    Number.parseFloat(paint['stroke-dashoffset'] ?? '') >= 1
  )
    return false;
  return !record.effects.some(({ clip }) =>
    clip?.shapes.some(({ geometry }) => Number(geometry['width']) === 0),
  );
}

function capturedFrame(records: readonly Paint[], svg: string, scene: string): Paint[] {
  const source = new DOMParser().parseFromString(svg, 'image/svg+xml');
  let strike = 0;
  return records
    .map((record) => {
      if (scene === 'myth-fact' && record.part === 'cam')
        return { ...record, part: `m${String(++strike)}-strike` };
      if (scene === 'ladder' && record.part === 'co-l') return { ...record, part: 'co-line' };
      return { ...record, part: record.part.toLowerCase() };
    })
    .filter((record) => {
      if (!visible(record)) return false;
      if (scene === 'term' && (record.part === 'd1' || record.part === 'd2')) {
        // The text paint record includes all words. The captured markup supplies their opacity.
        const spans = [...source.querySelectorAll(`[data-ks="${record.part}"] tspan`)];
        expect(spans).not.toHaveLength(0);
        return spans.some((span) => !/opacity:\s*0;/u.test(span.getAttribute('style') ?? ''));
      }
      return true;
    })
    .sort((a, b) => paintOrder(scene, a.part) - paintOrder(scene, b.part));
}

function paintOrder(scene: string, part: string): number {
  // Analogy registers paired rows instead of two separate columns. The facts'
  // status tag is registered before either statement. Neither layers overlap.
  if (scene === 'analogy') {
    const row = /^[lrc]([0-9])$/u.exec(part);
    if (row) return 1 + Number(row[1]);
  }
  if (scene === 'myth-fact' && part === 'r') return -1;
  return 0;
}

function referenceRole(
  scene: string,
  index: number,
  record: Paint,
  channel: 'fill' | 'stroke',
): string {
  const paint = record.paint[channel] ?? 'none';
  const { kind, part } = record;
  if (scene === 'myth-fact' && index === 2) {
    if (part === 'm' && kind === 'rect') return channel === 'fill' ? 'node' : 'border';
    if (part.endsWith('-strike') && channel === 'stroke') return 'connector';
  }
  if (scene === 'ladder') {
    if (part === 'co' && channel === 'stroke') return 'none';
    if (kind === 'circle' && paint === 'rgb(134 130 123)') return 'mark';
    if (index === 3 && part === 'p' && channel === 'stroke') return 'connector';
    if (index === 3 && part === 'pt' && channel === 'fill') return 'ink';
  }
  if (scene === 'checklist' && /^([ck])[0-9]$/u.test(part) && Number(part.slice(1)) < index - 1) {
    if (part.startsWith('c')) return channel === 'fill' ? 'node' : 'border';
    if (channel === 'stroke') return 'connector';
  }
  if (paint === 'none') return paint;
  const role = capturedRoles[paint];
  if (!role) throw new Error(`Unknown captured ${channel} ${paint} on ${part}`);
  return role;
}

function colors(svg: SVGSVGElement) {
  const read = new Map<string, string>([['none', 'none']]);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Unable to normalize SVG paint');
  const canonical = (paint: string) => {
    if (paint === 'none') return paint;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = 'transparent';
    const syntax = referencePaintSyntax(paint);
    if (!CSS.supports('color', syntax)) throw new Error(`Invalid reference paint ${paint}`);
    context.fillStyle = syntax;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data.join(',');
  };
  const probe = document.createElementNS(svgNS, 'path');
  probe.setAttribute('visibility', 'hidden');
  return {
    canonical,
    resolve(role: string) {
      const known = read.get(role);
      if (known !== undefined) return known;
      if (!probe.isConnected) svg.append(probe);
      probe.style.fill = `var(--_scene-${role})`;
      const resolved = canonical(getComputedStyle(probe).fill);
      read.set(role, resolved);
      return resolved;
    },
    remove: () => {
      probe.remove();
    },
  };
}

function checkOpacity(scene: string, index: number, expected: Paint, actual: Paint): void {
  const { part } = actual;
  const alpha = opacity(actual);
  if (scene === 'myth-fact' && /^m[12]$/u.test(part) && index > 0) {
    expect(alpha, part).toBeGreaterThanOrEqual(opacity(expected));
    expect(alpha, part).toBeLessThan(1);
  } else if (scene === 'ladder' && index === 2) {
    if (part === 'v14') expect(alpha, part).toBe(1);
    else expect(alpha, part).toBeGreaterThanOrEqual(0.28);
  } else if (
    (scene === 'myth-fact' && part.endsWith('-strike') && index === 1) ||
    (scene === 'question-answer' && (part === 'bar' || part === 'pz')) ||
    (scene === 'checklist' && /^t[0-9]$/u.test(part))
  ) {
    expect(alpha, part).toBeGreaterThanOrEqual(opacity(expected));
    if (scene !== 'myth-fact') expect(alpha, part).toBe(1);
  } else {
    expect(alpha, part).toBeCloseTo(opacity(expected), 2);
  }
}

function pathPoints(svg: SVGSVGElement, data: string): number[] {
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', data);
  path.setAttribute('visibility', 'hidden');
  svg.append(path);
  try {
    const length = path.getTotalLength();
    expect(length).toBeGreaterThan(0);
    return [0, 0.25, 0.5, 0.75, 1].flatMap((ratio) => {
      const { x, y } = path.getPointAtLength(length * ratio);
      return [x, y];
    });
  } finally {
    path.remove();
  }
}

function checkPath(svg: SVGSVGElement, expected: Paint, actual: Paint): void {
  const part = actual.part;
  expect(Number.parseFloat(actual.paint['stroke-width'] ?? ''), part).toBeGreaterThan(0);
  expect(Number.parseFloat(actual.paint['stroke-dashoffset'] ?? ''), part).toBe(0);
  const marker = actual.marker;
  if (part === 'co-line') {
    expect(marker?.shapes[0]?.paint['fill'], part).toBe(actual.paint['stroke']);
  } else {
    expect(marker, part).toBeUndefined();
  }
  const actualPoints = pathPoints(svg, actual.geometry['d'] ?? '');
  const from = pathPoints(svg, expected.geometry['d'] ?? '');
  if (part === 'ul' || part.endsWith('-strike')) {
    // Measured strokes follow the live text in the active font.
    const target = part === 'ul' ? '[part="ph"] tspan[fill]' : `[part="${part.slice(0, -7)}"] text`;
    const box = svg.querySelector<SVGGraphicsElement>(target)?.getBBox();
    if (!box) throw new Error(`Missing text measured by ${part}`);
    const y = part === 'ul' ? box.y + box.height + 2 : box.y + box.height / 2;
    expect(actualPoints[0], part).toBeCloseTo(box.x, 1);
    expect(actualPoints[8], part).toBeCloseTo(box.x + box.width, 1);
    for (const i of [1, 3, 5, 7, 9]) expect(actualPoints[i], part).toBeCloseTo(y, 1);
  } else {
    expect(actualPoints, part).toEqual(from);
    const dashed = (record: Paint) =>
      !record.geometry['pathLength'] && record.paint['stroke-dasharray'] !== 'none';
    expect(dashed(actual), part).toBe(dashed(expected));
  }
}

function checkText(svg: SVGSVGElement, expected: Paint, actual: Paint, row: number): void {
  const { part } = actual;
  const node = svg.querySelectorAll<SVGTextElement>(`[part="${part}"] text`)[row];
  if (!node) throw new Error(`Missing text row for ${part}`);
  expect(actual.text, part).toBe(expected.text);
  expect(actual.paint['text-anchor'], part).toBe(expected.paint['text-anchor']);
  expect(actual.paint['direction'], part).toBe(expected.paint['direction']);
  const size = Number.parseFloat(actual.paint['font-size'] ?? '');
  const originalSize = Number.parseFloat(expected.paint['font-size'] ?? '');
  expect(size, part).toBeGreaterThanOrEqual(originalSize * 0.65);
  expect(size, part).toBeLessThanOrEqual(originalSize * 1.3);
  const words = (record: Paint) => (record.spans ?? []).map(spanWord).filter(Boolean);
  // A write cue can put trailing punctuation in its own painted span.
  // The exact text and the paint of every span are checked independently.
  expect(words(actual), part).toEqual(words(expected));
  for (const span of node.querySelectorAll('tspan'))
    expect(visibleOpacity(span, svg), part).toBeCloseTo(opacity(actual), 2);

  const clips = actual.effects.flatMap(({ clip }) => clip?.shapes ?? []);
  expect(clips.length, part).toBe(
    expected.effects.flatMap(({ clip }) => clip?.shapes ?? []).length,
  );
  for (const { geometry } of clips) {
    const box = node.getBBox();
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((key) => Number(geometry[key]));
    if (x === undefined || y === undefined || width === undefined || height === undefined)
      throw new Error(`Missing clip bounds for ${part}`);
    expect(x, part).toBeLessThanOrEqual(box.x + 0.01);
    expect(y, part).toBeLessThanOrEqual(box.y + 0.01);
    expect(x + width, part).toBeGreaterThanOrEqual(box.x + box.width - 0.01);
    expect(y + height, part).toBeGreaterThanOrEqual(box.y + box.height - 0.01);
  }
}

export function compareIdeaReference(input: IdeaSpec, reference: string): void {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `preserves the captured ${input.type} paint at each beat end`,
    async (context) => {
      const prefix = `./fixtures/references/${input.type}/${reference}/captured/`;
      if (
        !Object.keys(capturedPaint).some((key) => key.startsWith(prefix)) &&
        !(await commands.referenceGateArmed())
      ) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      stylesheet(base + `ki-scene-${input.type} { --ki-scene-font-body: "Instrument Sans"; }`);
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      try {
        const scope = document.createElement('section');
        scope.setAttribute('data-ki-theme', 'onmars');
        scope.setAttribute('data-ki-color-scheme', 'light');
        document.body.append(scope);
        const scene = await mountIdea(input, 'reduced', scope);
        const svg = stageSvg(scene);
        const palette = colors(svg);
        try {
          for (const [index] of input.say.entries()) {
            const key = `${prefix}step-${String(index).padStart(2, '0')}`;
            const records = capturedPaint[`${key}.json`];
            const markup = capturedSvg[`${key}.svg`];
            if (!records?.length || !markup) throw new Error(`Missing captured frame ${key}`);
            const expected = capturedFrame(records, markup, input.type);
            await scene.goToStep(index);
            const actual = (scenePaintRecords(svg) as Paint[])
              .filter(visible)
              .sort((a, b) => paintOrder(input.type, a.part) - paintOrder(input.type, b.part));
            const id = ({ part, kind }: Paint) => `${part}:${kind}`;
            expect(actual.map(id), key).toEqual(expected.map(id));
            const rows = new Map<string, number>();
            for (const [slot, from] of expected.entries()) {
              const to = actual[slot];
              if (!to) throw new Error(`Missing ${id(from)} in ${key}`);
              for (const channel of ['fill', 'stroke'] as const) {
                const role = referenceRole(input.type, index, from, channel);
                expect(
                  palette.canonical(to.paint[channel] ?? 'none'),
                  `${key} ${id(from)} ${channel}`,
                ).toBe(palette.resolve(role));
                expect(Number(to.paint[`${channel}-opacity`]), id(from)).toBe(1);
              }
              expect(to.transform, id(from)).toEqual(from.transform);
              checkOpacity(input.type, index, from, to);
              if (to.kind === 'path') {
                checkPath(svg, from, to);
                continue;
              }
              for (const field of ['x', 'y', 'width', 'height', 'cx', 'cy', 'r']) {
                // Shared card fitting can move labels by a small amount inside the same box.
                if (
                  field === 'y' &&
                  to.kind === 'text' &&
                  ((input.type === 'analogy' && /^[lr][0-9]$/u.test(to.part)) ||
                    (input.type === 'myth-fact' && /^[mr]$/u.test(to.part)))
                ) {
                  expect(
                    Math.abs(Number(to.geometry[field]) - Number(from.geometry[field])),
                    id(from),
                  ).toBeLessThanOrEqual(2);
                } else {
                  expect(to.geometry[field], `${id(from)} ${field}`).toBe(from.geometry[field]);
                }
              }
              if (to.kind === 'text') {
                const row = rows.get(to.part) ?? 0;
                checkText(svg, from, to, row);
                const capturedSpans = from.spans ?? [];
                let word = -1;
                for (const span of to.spans ?? []) {
                  if (spanWord(span)) word += 1;
                  const capturedSpan = capturedSpans[word];
                  if (!spanWord(span))
                    expect(
                      capturedSpan?.text.trim().endsWith(span.text.trim()),
                      `${key} ${id(from)} punctuation`,
                    ).toBe(true);
                  const role = capturedRoles[capturedSpan?.paint['fill'] ?? ''];
                  if (!role) throw new Error(`Unknown captured word ink in ${id(from)}`);
                  expect(
                    palette.canonical(span.paint['fill'] ?? 'none'),
                    `${key} ${id(from)} ink for ${span.text}`,
                  ).toBe(palette.resolve(role));
                }
                expect(word + 1, `${key} ${id(from)} word ink count`).toBe(capturedSpans.length);
                rows.set(to.part, row + 1);
              }
            }
          }
        } finally {
          palette.remove();
        }
      } finally {
        document.fonts.delete(font);
      }
    },
  );
}
