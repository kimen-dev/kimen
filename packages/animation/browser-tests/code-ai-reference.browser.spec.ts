import { afterEach, beforeAll, expect, it } from 'vitest';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';

import { defineCustomElements } from '../loader/index.js';
import { examples } from './code-ai-cases.js';
import { mountCodeAi, stage, type SceneInput } from './code-ai-scene-fixture.js';

type SceneId = (typeof examples)[number]['type'];
type Paint = Readonly<Record<string, string>>;
interface Profile {
  readonly times: readonly number[];
  readonly locale: string;
  // Explicit state for a value embedded in the capture implementation.
  readonly packageData?: Readonly<Record<string, unknown>>;
}

interface AuthoredSpec extends SceneInput {
  readonly data: Readonly<Record<string, unknown>>;
}

interface PaintRecord {
  readonly part: string;
  readonly kind: string;
  readonly transform: readonly number[];
  readonly geometry: Paint;
  readonly effects: readonly { opacity: number }[];
  readonly paint: Paint;
  readonly marker?: { kind: string };
}

const profiles = import.meta.glob<Profile>('./fixtures/references/*/card/profile.json', {
  import: 'default',
  eager: true,
});
const specs = import.meta.glob<AuthoredSpec>('./fixtures/references/*/card/spec.json', {
  import: 'default',
  eager: true,
});
const captured = import.meta.glob<readonly PaintRecord[]>(
  './fixtures/references/*/card/captured/step-*.json',
  { import: 'default', eager: true },
);
const markup = import.meta.glob<string>('./fixtures/references/*/card/captured/step-*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const geometryParts = {
  'code-morph': ['ta', 'tb', 'pn'],
  trace: ['code', 'cur', 'vars', 'outb'],
  'call-stack': ['code', 'f0', 'f1', 'f2', 'f3'],
  sorting: ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
  'token-stream': ['ab0', 'ab1', 'ab2', 'ab3', 'bb0', 'bb1', 'bb2', 'bb3'],
  'agent-loop': ['u', 'call', 'res', 'ans', 'mo', 'to'],
} as const;

const textParts = {
  'code-morph': ['ta', 'tb', 'a', 'b', 'c', 'd', 'e', 'n1', 'n2', 'n3'],
  trace: [
    'lc0',
    'lc1',
    'lc2',
    'lc3',
    'lc4',
    'ln0',
    'ln1',
    'ln2',
    'ln3',
    'ln4',
    'vh',
    'vt',
    'vp',
    'nt',
    'np',
    'oh',
    'out',
  ],
  'call-stack': ['c0', 'c1', 'c2', 'c3', 'f0', 'f1', 'f2', 'f3', 'sh', 'res'],
  sorting: ['t0', 't1', 't2', 't3', 't4', 't5', 't6'],
  'token-stream': [
    'pr',
    'w1',
    'w2',
    'nh',
    'note',
    ...['a', 'b'].flatMap((side) =>
      [0, 1, 2, 3].flatMap((row) => [`${side}l${String(row)}`, `${side}v${String(row)}`]),
    ),
  ],
  'agent-loop': ['u', 'call', 'res', 'cl', 'rl', 'anst', 'mo', 'to', 'cl2', 'rl2', 'note'],
} as const;

// Recorded paint values identify the card's roles. Compare the package's live tokens for those roles.
const cardRoles: Paint = {
  'rgb(243 240 235)': 'node-muted',
  'rgb(255 255 255)': 'node',
  'rgb(255 235 229)': 'accent-soft',
  'rgb(24 22 19)': 'ink',
  'rgb(173 65 28)': 'accent-text',
  'rgb(94 89 83)': 'ink-muted',
  'rgb(107 102 95)': 'ink-subtle',
  'rgb(66 64 61)': 'mark',
  'rgb(64 155 63)': 'positive',
  'rgb(188 76 38)': 'accent',
  'rgb(134 130 123)': 'connector',
  'rgba(24 22 19 0.16)': 'border',
};

function normalize(text: string): string {
  return text.replace(/\s+/gu, ' ').trim();
}

function paintedText(row: SVGTextElement | undefined): string {
  if (!row) return '';
  const content = [...row.childNodes].map((node) => {
    if (!(node instanceof Element)) return node.textContent ?? '';
    const span = node as SVGTSpanElement;
    // The sidecar SVG preserves the per-word opacity omitted by the JSON capture.
    const opacity = span.style.opacity || (span.getAttribute('opacity') ?? '1');
    return Number(opacity) > 0 ? span.textContent : '';
  });
  return normalize(content.join(''));
}

function records(all: readonly PaintRecord[], id: string, kind: string): readonly PaintRecord[] {
  return all.filter(({ part, kind: shape }) => part.toLowerCase() === id && kind === shape);
}

function painted(row: PaintRecord): boolean {
  const [a = 1, b = 0, c = 0, d = 1] = row.transform;
  return (
    Math.abs(a * d - b * c) > 0.0001 &&
    row.paint['visibility'] !== 'hidden' &&
    row.effects.reduce((alpha, effect) => alpha * effect.opacity, 1) > 0 &&
    (row.kind !== 'rect' ||
      (Number(row.geometry['width']) > 0 && Number(row.geometry['height']) > 0))
  );
}

function origin(row: PaintRecord): readonly [number, number] {
  const [a = 1, b = 0, c = 0, d = 1, tx = 0, ty = 0] = row.transform;
  const x = Number(row.geometry['x'] ?? 0);
  const y = Number(row.geometry['y'] ?? 0);
  return [a * x + c * y + tx, b * x + d * y + ty];
}

function box(row: PaintRecord): readonly number[] {
  return [
    ...origin(row),
    Number(row.geometry['width'] ?? 0) * (row.transform[0] ?? 1),
    Number(row.geometry['height'] ?? 0) * (row.transform[3] ?? 1),
  ];
}

function textRows(svg: SVGSVGElement, attribute: 'part' | 'data-ks', id: string): SVGTextElement[] {
  return [...svg.querySelectorAll<SVGTextElement>('text')].filter(
    (node) => node.closest(`[${attribute}]`)?.getAttribute(attribute)?.toLowerCase() === id,
  );
}

function tokenPaint(svg: SVGSVGElement, role: string): string {
  const probe = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement;
  probe.style.fill = `var(--_scene-${role})`;
  svg.append(probe);
  const value = getComputedStyle(probe).fill.replace(/[, ]+/gu, ' ').replace(/\(\s+/u, '(');
  probe.remove();
  return value;
}

const paintCanvas = document.createElement('canvas');
paintCanvas.width = paintCanvas.height = 1;
const paintContext = paintCanvas.getContext('2d', { willReadFrequently: true });

function paintPixel(value: string): Uint8ClampedArray {
  if (!paintContext) throw new Error('Missing canvas for reference paint');
  paintContext.clearRect(0, 0, 1, 1);
  paintContext.fillStyle = 'transparent';
  if (value !== 'none') {
    paintContext.fillStyle = value.replace(
      /^rgba\(([^ ]+) ([^ ]+) ([^ ]+) ([^ ]+)\)$/u,
      'rgba($1, $2, $3, $4)',
    );
  }
  paintContext.fillRect(0, 0, 1, 1);
  return paintContext.getImageData(0, 0, 1, 1).data;
}

function checkPaint(
  svg: SVGSVGElement,
  expected: PaintRecord,
  actual: PaintRecord,
  scene: SceneId,
): void {
  for (const property of expected.kind === 'path' ? ['stroke'] : ['fill', 'stroke']) {
    const part = actual.part;
    const previous = expected.paint[property] ?? 'none';
    let role = cardRoles[previous];
    // The sorting marks now settle exactly at the held frames.
    if (scene === 'sorting' && previous.startsWith('color(srgb')) role = 'positive';
    // The candidate accent travels with the picked token, and the final text settles.
    if (scene === 'token-stream' && ['ab0', 'bb0', 'w2'].includes(part)) {
      if (role === 'accent') role = 'mark';
      if (role === 'accent-text') role = 'ink';
    }
    if (scene === 'agent-loop' && part === 'u' && actual.kind === 'text' && property === 'fill')
      role = 'on-ink';
    if (scene === 'trace' && part === 'cur' && property === 'stroke') role = 'accent';
    if (previous !== 'none') expect(role, `${part} ${property} card role`).toBeDefined();
    const expectedPixel = paintPixel(role ? tokenPaint(svg, role) : 'none');
    const actualPixel = paintPixel(actual.paint[property] ?? 'none');
    // Ink at the end of a pulse can still serialize as color(srgb), with subpixel rounding.
    expect(
      actualPixel.every((channel, index) => Math.abs(channel - Number(expectedPixel[index])) <= 1),
      `${part} ${property} should use ${role ?? 'none'}`,
    ).toBe(true);
  }
}

function expectedPart(scene: SceneId, id: string) {
  return scene === 'call-stack' && id === 'code' ? 'cam' : id;
}

function actualTextPart(scene: SceneId, id: string, index: number) {
  return scene === 'trace' && (id === 'nt' || id === 'np')
    ? `v${id === 'nt' ? '0' : '1'}s${String(Math.min(index, 3))}`
    : id;
}

function compareText(
  svg: SVGSVGElement,
  referenceSvg: SVGSVGElement,
  reference: readonly PaintRecord[],
  actual: readonly PaintRecord[],
  scene: SceneId,
  id: string,
  index: number,
): void {
  const target = actualTextPart(scene, id, index);
  const recorded = textRows(referenceSvg, 'data-ks', id);
  const drawn = textRows(svg, 'part', target);
  const showText = (
    all: readonly PaintRecord[],
    part: string,
    elements: readonly SVGTextElement[],
  ) =>
    records(all, part, 'text').flatMap((row, i) => {
      const text = paintedText(elements[i]);
      return painted(row) && text ? [{ row, text }] : [];
    });
  const expected = showText(reference, id, recorded);
  const received = showText(actual, target, drawn);
  expect(received.map(({ text }) => text).join(' '), id).toBe(
    expected.map(({ text }) => text).join(' '),
  );
  const [anchor] = expected;
  const [first] = received;
  if (!anchor || !first) return;
  const [x, y] = origin(anchor.row);
  const [nextX, nextY] = origin(first.row);
  if (scene === 'token-stream' && (id === 'w1' || id === 'w2')) {
    const lead = id === 'w1' ? 'pr' : 'w1';
    const [previous] = textRows(svg, 'part', lead);
    expect(previous, lead).toBeDefined();
    // The package includes the space in the token and removes the synthetic gaps in the capture.
    expect(nextX - Number(previous?.getAttribute('x')), id).toBeCloseTo(
      previous?.getComputedTextLength() ?? 0,
      0,
    );
  } else {
    expect(nextX, id).toBeCloseTo(x, 0);
  }
  // Text fitted inside a card can differ from its nominal baseline by a couple of units.
  expect(Math.abs(nextY - y), id).toBeLessThanOrEqual(2);
  expect(first.row.paint['text-anchor'], id).toBe(anchor.row.paint['text-anchor']);
  checkPaint(svg, anchor.row, first.row, scene);
}

const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });

beforeAll(async () => {
  await defineCustomElements();
  document.fonts.add(await font.load());
});
afterEach(() => {
  document.body.replaceChildren();
});

for (const { type } of examples) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `${type} preserves the painted card-size landmarks at each step end`,
    async () => {
      const directory = `./fixtures/references/${type}/card`;
      const profile = profiles[`${directory}/profile.json`];
      const spec = specs[`${directory}/spec.json`];
      if (!profile || !spec) throw new Error('Missing authored reference input');
      const files = Object.keys(captured).filter((file) =>
        file.startsWith(`${directory}/captured/`),
      );
      expect(files).toHaveLength(profile.times.length);
      const style = document.createElement('style');
      style.textContent = base + `ki-scene-${type} { --ki-scene-font-body: "Instrument Sans"; }`;
      document.body.append(style);
      const scene = await mountCodeAi({
        ...spec,
        data: { ...spec.data, ...profile.packageData },
      });
      scene.setAttribute('locale', profile.locale);
      scene.motion = 'full';
      for (const [index, time] of profile.times.entries()) {
        await scene.seek(time);
        const svg = stage(scene);
        const stem = `${directory}/captured/step-${String(index).padStart(2, '0')}`;
        const reference = captured[`${stem}.json`];
        const xml = markup[`${stem}.svg`];
        if (!reference || !xml) throw new Error('Missing captured step');
        const referenceSvg = new DOMParser().parseFromString(xml, 'text/html').querySelector('svg');
        if (!referenceSvg) throw new Error('Missing captured SVG');
        const actual = scenePaintRecords(svg) as unknown as readonly PaintRecord[];
        for (const id of geometryParts[type]) {
          const [expected] = records(reference, expectedPart(type, id), 'rect').filter(painted);
          const [received] = records(actual, id, 'rect').filter(painted);
          if (type === 'trace' && index === 4 && id === 'cur') {
            // The final output is the only accent. The cursor still reaches the final code line.
            expect(received).toBeUndefined();
            const [cursor] = records(actual, id, 'rect');
            expect(cursor && box(cursor)).toEqual(expected && box(expected));
            continue;
          }
          expect(Boolean(received), id).toBe(Boolean(expected));
          if (!received || !expected) continue;
          const previous = box(expected);
          box(received).forEach((value, dimension) => {
            expect(value, id).toBeCloseTo(previous[dimension] ?? 0, 0);
          });
          checkPaint(svg, expected, received, type);
        }
        for (const id of textParts[type])
          compareText(svg, referenceSvg, reference, actual, type, id, index);
        if (type === 'agent-loop') {
          for (const id of ['dn', 'up']) {
            const [expected] = records(reference, id, 'path').filter(painted);
            const [received] = records(actual, id, 'path').filter(painted);
            if (!expected || !received) throw new Error(`Missing connector ${id}`);
            expect(received.geometry['d'], id).toBe(expected.geometry['d']);
            expect(received.marker?.kind, id).toBe('marker');
            checkPaint(svg, expected, received, type);
          }
        }
      }
    },
  );
}
