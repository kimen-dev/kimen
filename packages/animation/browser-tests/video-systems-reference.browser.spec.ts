import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only reference comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Reference capture loads this same stylesheet.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Font pinned by the authored reference profile.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { videoScenes } from './video-systems-cases.js';
import { mountVideoScene, paintStyles, stageSvg } from './video-systems-fixture.js';

interface PaintRecord {
  readonly part: string;
  readonly kind: string;
  readonly geometry: Readonly<Record<string, string>>;
  readonly effects: readonly { readonly opacity: number }[];
  readonly transform: readonly number[];
  readonly paint: Readonly<Record<string, string>>;
  readonly text?: string;
}

const captured = import.meta.glob<PaintRecord[]>(
  './fixtures/references/*/card/captured/step-*.json',
  { import: 'default', eager: true },
);

const witnessParts: Record<string, readonly (readonly string[])[]> = {
  'title-card': [
    ['n', 'k'],
    ['n', 'k', 't1', 't2'],
    ['n', 'k', 't1', 't2', 'r'],
  ],
  'lower-third': [['note'], ['nb', 'nt', 'note'], ['nb', 'nt', 'rb', 'rt', 'note'], ['note']],
  'ui-walkthrough': [
    ['win', 'm0', 'm1', 'm2', 'h1', 'cur'],
    ['win', 'sel', 'm0', 'm1', 'm2', 'h2', 'row', 'trk', 'kn', 'cur'],
    ['win', 'sel', 'm0', 'm1', 'm2', 'h2', 'row', 'trk', 'kn', 'cur'],
    ['win', 'sel', 'm0', 'm1', 'm2', 'h2', 'row', 'trk', 'kn', 'cur', 'ok'],
  ],
  agents: Array.from({ length: 4 }, () => [
    'sim',
    'ylab',
    'lgd0',
    'lgd1',
    'lgd2',
    'lg0',
    'lg1',
    'lg2',
    'note',
  ]),
  sampling: [['balls'], ['balls'], ['balls'], ['balls', 'bell']],
};

function comparable(records: readonly PaintRecord[], parts: readonly string[], scene: string) {
  return records
    .filter(
      ({ part, effects }) =>
        parts.includes(part) &&
        !(scene === 'sampling' && part === 'balls' && effects.some(({ opacity }) => opacity === 0)),
    )
    .map((record) => {
      const { part, kind, geometry, paint, text, transform } = record;
      const type =
        kind === 'text'
          ? {
              anchor: paint['text-anchor'],
              size: paint['font-size'],
              weight: paint['font-weight'],
            }
          : undefined;
      const roleChanged =
        (scene === 'title-card' && part === 'n') ||
        (scene === 'ui-walkthrough' && part === 'sel') ||
        (scene === 'agents' && ['sim', 'lgd0', 'lgd2'].includes(part)) ||
        (scene === 'sampling' && part === 'balls');
      // These radii depend on the live theme. Other geometry is authored.
      const authored = Object.fromEntries(
        Object.entries(geometry).filter(([key]) => !['rx', 'ry', 'pathLength'].includes(key)),
      );
      return {
        part,
        kind,
        geometry: authored,
        transform,
        text,
        type,
        ink: roleChanged ? undefined : [paint['fill'], paint['stroke']],
      };
    });
}

for (const { define, profile, input } of videoScenes) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `matches the captured authored ${input.type} step-end composition`,
    async (context) => {
      const prefix = `./fixtures/references/${input.type}/card/captured/step-`;
      const frames = Object.keys(captured).filter((path) => path.startsWith(prefix));
      if (frames.length === 0 && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(frames).toHaveLength(profile.times.length);
      const styling = paintStyles(
        base + `\nki-scene-${input.type} { --ki-scene-font-body: "Instrument Sans"; }`,
      );
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      define();
      const scene = await mountVideoScene(input);
      const times = profile.productionTimes ?? profile.times;
      try {
        for (const [index, time] of times.entries()) {
          await scene.seek(time);
          const parts = witnessParts[input.type]?.[index] ?? [];
          const key = `${prefix}${String(index).padStart(2, '0')}.json`;
          const expected = captured[key];
          expect(expected).toBeDefined();
          const stage = stageSvg(scene);
          const actual = scenePaintRecords(stage) as PaintRecord[];
          const reference = comparable(expected ?? [], parts, input.type);
          expect(reference.length).toBeGreaterThan(0);
          expect(comparable(actual, parts, input.type), `step ${String(index + 1)}`).toEqual(
            reference,
          );
        }
      } finally {
        scene.remove();
        styling.remove();
        document.fonts.delete(font);
      }
    },
  );
}
