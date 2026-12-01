import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import { defineCustomElements } from '../loader/index.js';
import { mountMechanism, paintStyles, type SceneInput, stageOf } from './mechanism-fixture.js';

import { type PaintSnapshot, witness } from './fixtures/reference-witness.js';

const inputs = import.meta.glob<SceneInput>('./fixtures/references/*/card/spec.json', {
  import: 'default',
  eager: true,
});
const profiles = import.meta.glob<{ times: number[]; locale: string }>(
  './fixtures/references/*/card/profile.json',
  {
    import: 'default',
    eager: true,
  },
);
const captures = import.meta.glob<readonly PaintSnapshot[]>(
  './fixtures/references/*/card/captured/step-*.json',
  {
    import: 'default',
    eager: true,
  },
);

// Keep the comparison at the held stage's authored positions. Token substitutions,
// semantic signs and the camera's off-branch fade are covered by scene contracts.
interface Witness {
  readonly part: string;
  readonly kind: 'rect' | 'text' | 'path';
  readonly reference?: string;
  readonly tolerance?: number;
  readonly paint?: 'ribbon' | 'backed-dash';
}
const rects = (...parts: string[]): Witness[] => parts.map((part) => ({ part, kind: 'rect' }));
const words = (...parts: string[]): Witness[] => parts.map((part) => ({ part, kind: 'text' }));
const paths = (...parts: string[]): Witness[] => parts.map((part) => ({ part, kind: 'path' }));

const probes: Readonly<Record<string, readonly Witness[]>> = {
  tree: [
    ...rects('html', 'head', 'body', 'title', 'header', 'main', 'footer', 'article', 'aside'),
    ...words('html', 'head', 'body', 'title', 'header', 'main', 'footer', 'article', 'aside'),
    ...paths('ehead', 'ebody', 'etitle', 'eheader', 'emain', 'efooter', 'earticle', 'easide'),
  ],
  network: [
    ...rects('g', 'u', 'p', 'i', 'pa', 'db'),
    ...words('g', 'p', 'pa'),
    ...paths('eg1', 'eg2', 'e3', 'e4', 'e5', 'e6', 'e7'),
  ],
  'what-if': [
    ...rects('tr1', 'bar1', 'tr2', 'bar2'),
    ...words('tl', 'tv', 'k0', 'k1', 'k2', 'pl1', 'pl2', 'll1', 'll2', 'nv1', 'nv2', 'note'),
    ...paths('trk'),
    { part: 'lim1', kind: 'path', paint: 'backed-dash' },
    { part: 'lim2', kind: 'path', paint: 'backed-dash' },
  ],
  'flow-volume': [
    ...rects('l0', 'l1', 'l2', 'r0', 'r1').map((entry) => ({
      ...entry,
      reference: entry.part.toUpperCase(),
    })),
    ...words('lt0', 'lt1', 'lt2', 'rt0', 'rt1').map((entry) => ({
      ...entry,
      reference: entry.part.replace(/^./u, (side) => side.toUpperCase()),
    })),
    ...Array.from(
      { length: 6 },
      (_, index): Witness => ({
        part: `f${String(Math.floor(index / 2))}-${String(index % 2)}`,
        reference: `f${String(index)}`,
        kind: 'path',
        paint: 'ribbon',
      }),
    ),
    ...words('note'),
  ],
  'stock-flow': [
    ...rects('tank'),
    { part: 'lvl', kind: 'rect', tolerance: 6.2 },
    ...words('il', 'ol', 'ol2', 'q'),
    ...paths('in', 'out'),
  ],
};

function bounds(shape: PaintSnapshot): readonly number[] {
  const [a = 1, , , d = 1, dx = 0, dy = 0] = shape.transform;
  return [
    Number(shape.geometry['x']) * a + dx,
    Number(shape.geometry['y']) * d + dy,
    Number(shape.geometry['width']) * a,
    Number(shape.geometry['height']) * d,
  ];
}

const vertices = (shape: PaintSnapshot) =>
  (shape.geometry['d']?.match(/-?\d+(?:\.\d+)?/gu) ?? []).map(Number);

function compareRibbon(painted: PaintSnapshot, original: PaintSnapshot) {
  // The card's stroke defines the center and thickness of the new filled path.
  const path = vertices(painted);
  const upper = path.slice(0, 8);
  const lower = [13, 14, 11, 12, 9, 10, 6, 8].map((index) => path[index] ?? NaN);
  const center = vertices(original);
  const thickness = Number.parseFloat(original.paint['stroke-width'] ?? '');
  expect(path).toHaveLength(15);
  expect(painted.geometry['d']).toMatch(/Z$/iu);
  expect(painted.paint['fill']).not.toBe('none');
  expect(painted.paint['stroke']).toBe('none');
  expect(painted.paint['fill-opacity']).toBe('1');
  expect(painted.transform).toEqual(original.transform);
  for (const [index, top] of upper.entries()) {
    const bottom = lower[index] ?? NaN;
    expect((top + bottom) / 2).toBeCloseTo(center[index] ?? NaN, 2);
    expect(bottom - top).toBeCloseTo(index % 2 === 0 ? 0 : thickness, 2);
  }
  const revealed = painted.effects
    .flatMap(({ clip }) => clip?.shapes ?? [])
    .find((shape) => shape.kind === 'rect');
  expect(
    Number(revealed?.geometry['x']) + Number(revealed?.geometry['width']),
  ).toBeGreaterThanOrEqual(494);
}

afterEach(() => {
  document.body.replaceChildren();
});

for (const [file, input] of Object.entries(inputs)) {
  const directory = file.slice(0, -'spec.json'.length);
  const profile = profiles[`${directory}profile.json`];
  const witnesses = probes[input.type];
  if (!profile || !witnesses) continue;
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `${input.type} matches its captured held geometry and narration marks`,
    async () => {
      const frames = Object.keys(captures).filter((file) => file.startsWith(directory));
      expect(frames).toHaveLength(profile.times.length);
      paintStyles(base + `ki-scene-${input.type} { --ki-scene-font-body: "Instrument Sans"; }`);
      const font = await new FontFace('Instrument Sans', `url(${fontUrl})`, {
        weight: '100 900',
      }).load();
      document.fonts.add(font);
      await defineCustomElements(window);
      const scene = await mountMechanism(input, { motion: 'full' });
      try {
        for (const [step, time] of profile.times.entries()) {
          await scene.seek(time);
          const actual = scenePaintRecords(stageOf(scene)) as readonly PaintSnapshot[];
          const path = `${directory}captured/step-${String(step).padStart(2, '0')}.json`;
          const reference = captures[path];
          if (!reference) throw new Error(`Missing reference ${path}`);
          let compared = 0;
          for (const probe of witnesses) {
            const dashed = probe.paint === 'backed-dash';
            const original = witness(reference, probe.reference ?? probe.part, probe.kind, dashed);
            const painted = witness(actual, probe.part, probe.kind, dashed);
            // Tree omits the off-branch marks in the zoomed-in step so they
            // cannot be clipped unpredictably at the edge of the stage.
            const offBranch =
              input.type === 'tree' &&
              step === 3 &&
              ['html', 'head', 'title', 'ehead', 'ebody', 'etitle'].includes(probe.part);
            const description = `Step ${String(step + 1)} ${probe.part} ${probe.kind}`;
            expect(!!painted, description).toBe(!offBranch && !!original);
            if (!original || !painted) continue;
            compared += 1;
            expect(
              painted.effects.every(({ opacity }) => opacity >= 0.99),
              description,
            ).toBe(true);
            if (probe.kind === 'text') {
              expect(painted.text, description).toBe(original.text);
              expect(painted.paint['fill'], description).not.toBe('none');
              expect(painted.paint['text-anchor'], description).toBe(original.paint['text-anchor']);
              expect(Number(painted.geometry['x']), description).toBeCloseTo(
                Number(original.geometry['x']),
                2,
              );
              // Box labels center using measured font metrics.
              const baselineTolerance =
                input.type === 'tree' || input.type === 'network' ? 5 : 0.05;
              expect(
                Math.abs(Number(painted.geometry['y']) - Number(original.geometry['y'])),
                description,
              ).toBeLessThanOrEqual(baselineTolerance);
            } else if (probe.paint === 'ribbon') {
              compareRibbon(painted, original);
            } else if (probe.kind === 'path') {
              expect(vertices(painted), description).toEqual(vertices(original));
              expect(painted.paint['fill'], description).toBe('none');
              expect(painted.paint['stroke'], description).not.toBe('none');
              expect(painted.paint['stroke-opacity'], description).toBe(
                original.paint['stroke-opacity'],
              );
              expect(
                Number.parseFloat(painted.paint['stroke-width'] ?? ''),
                description,
              ).toBeCloseTo(Number.parseFloat(original.paint['stroke-width'] ?? ''), 2);
              expect(painted.paint['stroke-linecap'], description).toBe(
                original.paint['stroke-linecap'],
              );
              expect(painted.geometry['pathLength'], description).toBe(
                original.geometry['pathLength'],
              );
              expect(painted.transform, description).toEqual(original.transform);
            } else {
              expect(painted.paint['fill'], description).not.toBe('none');
              const expected = bounds(original);
              bounds(painted).forEach((value, i) => {
                expect(
                  Math.abs(value - (expected[i] ?? Number.NaN)),
                  probe.part,
                ).toBeLessThanOrEqual(probe.tolerance ?? 0.5);
              });
            }
          }
          expect(compared).toBeGreaterThan(0);
        }
      } finally {
        document.fonts.delete(font);
      }
    },
  );
}
