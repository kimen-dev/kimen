import { afterEach, expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import { defineCustomElements } from '../loader/index.js';
import { mountMechanism, paintStyles, type SceneInput, stageOf } from './mechanism-fixture.js';

interface PaintSnapshot {
  readonly part: string;
  readonly kind: string;
  readonly text?: string;
  readonly geometry: Readonly<Record<string, string>>;
  readonly effects: readonly { opacity: number }[];
  readonly transform: readonly number[];
  readonly paint: Readonly<Record<string, string>>;
}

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
}
const rects = (...parts: string[]): Witness[] => parts.map((part) => ({ part, kind: 'rect' }));
const words = (...parts: string[]): Witness[] => parts.map((part) => ({ part, kind: 'text' }));
const paths = (...parts: string[]): Witness[] => parts.map((part) => ({ part, kind: 'path' }));

const probes: Readonly<Record<string, readonly Witness[]>> = {
  tree: [
    ...rects('html', 'head', 'body', 'title', 'header', 'main', 'footer', 'article', 'aside'),
    ...words('html', 'body', 'main', 'article', 'aside'),
    ...paths('ehead', 'eheader', 'earticle'),
  ],
  network: [
    ...rects('g', 'u', 'p', 'i', 'pa', 'db'),
    ...words('g', 'p', 'pa'),
    ...paths('eg1', 'eg2', 'e3', 'e4', 'e5', 'e6', 'e7'),
  ],
  'what-if': [
    ...rects('tr1', 'bar1', 'tr2', 'bar2'),
    ...words('tl', 'k0', 'k1', 'k2', 'pl1', 'pl2', 'll1', 'll2', 'nv1', 'nv2', 'note'),
    ...paths('trk', 'lim1', 'lim2'),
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

function visible(shape: PaintSnapshot): boolean {
  if (shape.effects.some((effect) => effect.opacity < 0.99)) return false;
  if (shape.kind === 'path' && Number(shape.paint['stroke-dashoffset']) === 1) return false;
  if (
    shape.kind === 'rect' &&
    (Number(shape.geometry['width']) === 0 || !shape.transform[0] || !shape.transform[3])
  )
    return false;
  return true;
}

function bounds(shape: PaintSnapshot): readonly number[] {
  const [a = 1, , , d = 1, dx = 0, dy = 0] = shape.transform;
  return [
    Number(shape.geometry['x']) * a + dx,
    Number(shape.geometry['y']) * d + dy,
    Number(shape.geometry['width']) * a,
    Number(shape.geometry['height']) * d,
  ];
}

const vertices = (path: string) => path.match(/-?\d+(?:\.\d+)?/gu)?.map(Number);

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
    async (context) => {
      const frames = Object.keys(captures).filter((file) => file.startsWith(directory));
      if (frames.length === 0 && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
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
            const finds = (record: PaintSnapshot, part: string) =>
              record.part === part && record.kind === probe.kind;
            const original = reference.find(
              (record) => finds(record, probe.reference ?? probe.part) && visible(record),
            );
            if (!original) continue;
            if (
              input.type === 'tree' &&
              step === 3 &&
              ['html', 'head', 'title', 'ehead'].includes(probe.part)
            )
              continue;
            const painted = actual.find((record) => finds(record, probe.part) && visible(record));
            expect(painted, `Step ${String(step + 1)} part ${probe.part}`).toBeDefined();
            if (!painted) continue;
            compared += 1;
            if (probe.kind === 'text') {
              expect(painted.text).toBe(original.text);
            } else if (probe.kind === 'path') {
              expect(vertices(painted.geometry['d'] ?? '')).toEqual(
                vertices(original.geometry['d'] ?? ''),
              );
            } else {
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
