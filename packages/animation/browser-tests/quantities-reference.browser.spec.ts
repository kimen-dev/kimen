import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only SVG comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { examples } from './quantities-examples.js';
import { mountQuantities, stageSvg } from './quantities-fixture.js';

interface RecordOfPaint {
  part: string;
  kind: string;
  geometry: Record<string, string>;
  effects: readonly { opacity: number }[];
  transform: readonly number[];
  paint: Record<string, string>;
  text?: string;
}

const captured = import.meta.glob<readonly RecordOfPaint[]>(
  './fixtures/references/*/card/captured/step-*.json',
  { import: 'default', eager: true },
);

const opacity = (record: RecordOfPaint) =>
  record.effects.reduce((value, effect) => value * effect.opacity, 1);

function isPainted(record: RecordOfPaint): boolean {
  return (
    opacity(record) > 0 &&
    record.paint['stroke-opacity'] !== '0' &&
    Number.parseFloat(record.paint['stroke-dashoffset'] ?? '0') !== 1 &&
    record.geometry['height'] !== '0' &&
    // The card collapses deviations with a scale. Production animates the height.
    !(record.kind === 'rect' && record.transform[3] === 0)
  );
}

function referenceParts(scene: string, records: readonly RecordOfPaint[]): RecordOfPaint[] {
  const aliases: Record<string, string> = {
    city: 'city-4',
    river: 'river-4',
    pitch: 'pitch-2',
    pl: 'pitch-lines-2',
    house: 'house-1',
    me: 'me-0',
  };
  const blocks = Array.from({ length: 25 }, (_, index) => index).filter((index) => index !== 12);
  return records.filter(isPainted).map((record) => {
    let part = record.part === 'co-l' ? 'co-line' : record.part;
    if (scene === 'scale-ladder') {
      if (part === 'cam') {
        const index = blocks.shift();
        if (index === undefined) throw new Error('Unexpected artwork in the camera layer');
        part = `block-3-${String(Math.floor(index / 5))}-${String(index % 5)}`;
      } else {
        part = aliases[part] ?? part;
      }
    }
    return { ...record, part };
  });
}

const numberPattern = /-?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/giu;

function compareGeometry(
  scene: string,
  actual: RecordOfPaint,
  expected: RecordOfPaint,
  label: string,
) {
  const { part } = expected;
  for (const [key, value] of Object.entries(expected.geometry)) {
    if (key === 'pathLength' || (scene === 'aggregate' && key === 'rx')) continue;
    const received = actual.geometry[key];
    if (scene === 'relationship') {
      // The card example's lowest shifted dot would cross the axis. The plot is translated up by 9.
      if ((key === 'cy' && actual.kind === 'circle') || (key === 'y' && part === 'co')) {
        expect(Number(received), label).toBeCloseTo(Number(value) - 9, 3);
        continue;
      }
      if (part === 'co-line' && key === 'd') {
        expect(received, label).toBe('M 312 141 H 342');
        continue;
      }
      if (part === 'tr' && key === 'd') continue; // Fitted from the points, covered by S37.
    }
    if (scene === 'scale-ladder' && key === 'd') {
      if (received === undefined) throw new Error(`${label} is missing its path`);
      expect(received.replace(numberPattern, '#'), label).toBe(value.replace(numberPattern, '#'));
      const coordinates = [...received.matchAll(numberPattern)].map(([coordinate]) =>
        Number(coordinate),
      );
      const reference = [...value.matchAll(numberPattern)].map(([coordinate]) =>
        Number(coordinate),
      );
      expect(coordinates).toHaveLength(reference.length);
      for (const [index, coordinate] of coordinates.entries()) {
        // Chromium rounds the largest camera-local path coordinates to six significant digits.
        const target = reference[index] ?? 0;
        expect(Math.abs(coordinate - target), label).toBeLessThanOrEqual(
          Math.max(0.001, Math.abs(target) * 0.000002),
        );
      }
      continue;
    }
    expect(received, `${label} ${key}`).toBe(value);
  }
  expect(actual.transform, label).toHaveLength(expected.transform.length);
  for (const [index, coordinate] of actual.transform.entries())
    expect(coordinate, label).toBeCloseTo(expected.transform[index] ?? 0, 3);
}

function comparePaint(
  scene: string,
  actual: RecordOfPaint,
  expected: RecordOfPaint,
  index: number,
  label: string,
) {
  const { part, kind } = expected;
  const keys =
    kind === 'text'
      ? ['fill', 'font-family', 'font-size', 'font-weight', 'text-anchor']
      : ['fill', 'stroke'];
  for (const key of keys) {
    // The scene spec records each contrast-driven change of paint role.
    if (key === 'fill' && part === 'note') continue;
    if (
      key === 'stroke' &&
      ((part === 'mean' && index < 4) ||
        part === 'tr' ||
        (scene === 'scale-ladder' &&
          (part === 'city-4' || (/^q\d$/u.test(part) && part !== `q${String(index)}`))))
    )
      continue;
    expect(actual.paint[key], `${label} ${key}`).toBe(expected.paint[key]);
  }
  if (scene === 'distribution' && index === 2 && /^d\d+$/u.test(part) && opacity(expected) < 1) {
    expect(opacity(actual), label).toBeGreaterThan(opacity(expected));
    expect(opacity(actual), label).toBeLessThan(1);
  } else {
    expect(opacity(actual), label).toBeCloseTo(opacity(expected), 2);
  }
}

for (const { id, define, input, profile } of examples) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `matches the captured ${id} step ends, allowing the recorded production deviations`,
    async (context) => {
      const prefix = `./fixtures/references/${id}/card/captured/step-`;
      const frames = Object.keys(captured).filter((key) => key.startsWith(prefix));
      if (!frames.length && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(frames).toHaveLength(profile.times.length);
      const style = document.createElement('style');
      const tag = `ki-scene-${id}`;
      style.textContent = base + `${tag} { --ki-scene-font-body: "Instrument Sans"; }`;
      document.head.append(style);
      const font = new FontFace(profile.bodyFont, `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      define();
      const scene = await mountQuantities(tag, input);
      scene.lang = profile.locale;
      try {
        for (const [index, time] of profile.times.entries()) {
          await scene.seek(time);
          const records = (scenePaintRecords(stageSvg(scene)) as readonly RecordOfPaint[]).filter(
            isPainted,
          );
          const rings = records.filter(({ part }) => part.startsWith('mark-ring-'));
          if (id === 'unit-chart') {
            expect(rings.map(({ part }) => part)).toEqual(
              index === 1
                ? Array.from(
                    { length: input.data.markedCount },
                    (_, index) => `mark-ring-${String(index * 4)}`,
                  )
                : [],
            );
          }
          const painted = records.filter((record) => !rings.includes(record));
          const key = `${prefix}${String(index).padStart(2, '0')}.json`;
          const expected = captured[key];
          if (!expected) throw new Error(`Missing reference frame ${key}`);
          const reference = referenceParts(id, expected);
          const label = `${id} step ${String(index + 1)}`;
          expect(
            painted.map(({ part, kind }) => [part, kind]),
            label,
          ).toEqual(reference.map(({ part, kind }) => [part, kind]));
          for (const [position, entry] of reference.entries()) {
            const actual = painted[position];
            if (!actual) throw new Error(`${label} is missing ${entry.part}`);
            const mark = `${label} ${entry.part} ${entry.kind}`;
            expect(actual.text, mark).toBe(entry.text);
            compareGeometry(id, actual, entry, mark);
            comparePaint(id, actual, entry, index, mark);
          }
        }
      } finally {
        style.remove();
        scene.remove();
        document.fonts.delete(font);
      }
    },
  );
}
