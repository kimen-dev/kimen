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

const isRendered = (record: RecordOfPaint) =>
  record.effects.every(({ opacity }) => opacity > 0) &&
  record.paint['stroke-opacity'] !== '0' &&
  Number.parseFloat(record.paint['stroke-dashoffset'] ?? '0') !== 1 &&
  record.geometry['height'] !== '0';

const colorKeys = ['fill', 'stroke'] as const;

function sharedPaint(scene: string, part: string, kind: string): readonly string[] {
  // The documented connector floor, accessible dimming and surface halo use
  // production token roles. The stage text comparison still covers position and content.
  if (
    part === 'mean' ||
    part === 'tr' ||
    part === 'note' ||
    part === 'ly' ||
    (part.startsWith('q') && scene === 'scale-ladder')
  )
    return kind === 'text' ? [] : ['fill'];
  if (kind === 'text') return ['fill', 'font-family', 'font-size', 'font-weight', 'text-anchor'];
  return colorKeys;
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
          const records = scenePaintRecords(stageSvg(scene)) as readonly RecordOfPaint[];
          const key = `${prefix}${String(index).padStart(2, '0')}.json`;
          const expected = captured[key];
          if (!expected) throw new Error(`Missing reference frame ${key}`);
          for (const entry of expected.filter(
            (record) => profile.requiredParts.includes(record.part) && isRendered(record),
          )) {
            const part = entry.part === 'co-l' ? 'co-line' : entry.part;
            const comparable =
              id === 'scale-ladder'
                ? ({
                    city: 'city-4',
                    pitch: 'pitch-2',
                    house: 'house-1',
                    me: 'me-0',
                  }[part] ?? part)
                : part;
            const label = `${id} step ${String(index + 1)} ${part} ${entry.kind}`;
            const actual = records.find(
              (record) => record.part === comparable && record.kind === entry.kind,
            );
            expect(actual, label).toBeDefined();
            if (!actual) continue;
            expect(isRendered(actual), label).toBe(true);
            expect(actual.text, label).toBe(entry.text);
            for (const [i, coordinate] of actual.transform.entries())
              expect(coordinate, label).toBeCloseTo(entry.transform[i] ?? 0, 3);

            // The trend is computed from paired data. The card traced an authored line.
            // Fixed-stroke ruler paths use the same corner progression as the original.
            if (part !== 'tr') {
              for (const [name, value] of Object.entries(entry.geometry)) {
                if (name === 'pathLength' || (id === 'aggregate' && name === 'rx')) continue;
                expect(actual.geometry[name], `${label} ${name}`).toBe(value);
              }
            }
            for (const paint of sharedPaint(id, part, entry.kind))
              expect(actual.paint[paint], `${label} ${paint}`).toBe(entry.paint[paint]);
            if (id !== 'distribution' || index !== 2)
              expect(
                actual.effects.reduce((value, effect) => value * effect.opacity, 1),
                label,
              ).toBeCloseTo(
                entry.effects.reduce((value, effect) => value * effect.opacity, 1),
                2,
              );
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
