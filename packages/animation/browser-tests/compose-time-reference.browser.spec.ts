import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import tokens from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineCustomElement as defineExponential } from '../dist/components/ki-scene-exponential.js';
import { defineCustomElement as definePartWhole } from '../dist/components/ki-scene-part-whole.js';
import { defineCustomElement as defineStates } from '../dist/components/ki-scene-states.js';
import { defineCustomElement as defineTimeline } from '../dist/components/ki-scene-timeline.js';
import { defineCustomElement as defineTrend } from '../dist/components/ki-scene-trend.js';
import { defineCustomElement as defineWaterfall } from '../dist/components/ki-scene-waterfall.js';
import { mountScene, stageOf } from './compose-time-fixture.js';
import { examples } from './fixtures/compose-time.js';

interface Paint {
  readonly part: string;
  readonly kind: string;
  readonly effects: readonly { readonly opacity: number }[];
  readonly geometry: Readonly<Record<string, string>>;
  readonly paint: Readonly<Record<string, string>>;
  readonly transform: readonly (string | number)[];
  readonly text?: string;
}

const references = import.meta.glob<Paint[]>('./fixtures/references/*/*/captured/step-*.json', {
  import: 'default',
  eager: true,
});

const cells = [
  ...Array.from({ length: 7 }, (_, index) => `L${String(index)}`),
  ...Array.from({ length: 64 }, (_, index) => `R${String(index)}`),
];

const cases = [
  {
    id: 'part-whole',
    directory: 'four-parts',
    define: definePartWhole,
    times: [1.999, 4.399, 6.599, 8.8],
    parts: ['w', 's0', 's1', 's2', 's3', 'n0', 'n1', 'p0', 'p1', 'tot', 'tot2'],
    renamed: {},
    adapted: ['s1', 'n0', 'n1', 'p0', 'p1'],
  },
  {
    id: 'waterfall',
    directory: 'six-bars',
    define: defineWaterfall,
    times: [1.799, 3.399, 4.999, 6.599, 8.8],
    parts: ['ax', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'c0', 'c1', 'c2', 'c3', 'c4', 'v2', 'n5'],
    renamed: {},
    adapted: ['v2'],
  },
  {
    id: 'timeline',
    directory: 'five-events',
    define: defineTimeline,
    times: [1.999, 4.399, 6.799, 9.2],
    parts: ['ax', 'ph', 'm0', 'm1', 'm2', 'm3', 'm4', 'Y4', 'T4', 'era', 'eraT'],
    renamed: { Y4: 'date4', T4: 'event4', eraT: 'era-t' },
    adapted: ['m0', 'm1', 'm2', 'm3', 'm4', 'Y4', 'era', 'eraT'],
  },
  {
    id: 'trend',
    directory: 'launch',
    define: defineTrend,
    times: [2.999, 4.999, 6.999, 9.4],
    parts: ['ax', 'ln', 'd4', 'd11', 'ref', 'gap', 'gt'],
    renamed: {},
    adapted: ['d4', 'ref', 'gt'],
  },
  {
    id: 'exponential',
    directory: 'six-days',
    define: defineExponential,
    times: [1.599, 3.799, 5.799, 8.4],
    parts: ['nl', 'nr', 'day', ...cells],
    renamed: Object.fromEntries(cells.map((cell) => [cell, cell.toLowerCase()])),
    adapted: ['nl', 'nr'],
  },
  {
    id: 'states',
    directory: 'four-states',
    define: defineStates,
    times: [2.199, 3.999, 5.799, 7.599, 9.6],
    parts: ['s0', 's1', 's2', 's3', 'a0', 'a1', 'a2', 'sc', 'c0', 'c1', 'ec'],
    renamed: {},
    adapted: ['s0', 's1', 's2', 's3', 'sc', 'a0', 'a1', 'a2'],
  },
] satisfies readonly {
  id: keyof typeof examples;
  directory: string;
  define: () => void;
  times: readonly number[];
  parts: readonly string[];
  renamed: Readonly<Record<string, string>>;
  adapted: readonly string[];
}[];

function visible(record: Paint): boolean {
  return (
    !record.effects.some(({ opacity }) => opacity < 0.05) &&
    Number(record.paint['stroke-opacity'] ?? 1) >= 0.05 &&
    !(
      record.geometry['pathLength'] === '1' &&
      Number.parseFloat(record.paint['stroke-dashoffset'] ?? '') >= 1
    )
  );
}

function comparable(records: readonly Paint[], part: string): Paint[] {
  return records.filter((record) => record.part === part && visible(record));
}

function numericPath(path: string): number[] {
  return (path.match(/-?\d+(?:\.\d+)?/gu) ?? []).map(Number);
}

for (const { id, directory, define, times, parts, renamed, adapted } of cases) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `matches the authored ${id} composition at all captured step ends`,
    async (context) => {
      const prefix = `./fixtures/references/${id}/${directory}/captured/step-`;
      const captures = Object.entries(references).filter(([path]) => path.startsWith(prefix));
      if (!captures.length && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(captures).toHaveLength(times.length);
      const style = document.createElement('style');
      style.textContent = tokens + `ki-scene-${id} { --ki-scene-font-body: "Instrument Sans"; }`;
      document.head.append(style);
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      define();
      const scene = await mountScene(id, examples[id].card);
      scene.locale = 'en';
      try {
        for (const [index, time] of times.entries()) {
          await scene.seek(time);
          const actual = scenePaintRecords(stageOf(scene)) as readonly Paint[];
          const path = `${prefix}${String(index).padStart(2, '0')}.json`;
          const expected = references[path];
          if (!expected) throw new Error(`Missing reference frame ${path}`);
          for (const part of parts) {
            const original = comparable(expected, part);
            const rendered = comparable(actual, (renamed as Record<string, string>)[part] ?? part);
            const evidence = `${id} step ${String(index + 1)} ${part}`;
            expect(
              rendered.map(({ kind }) => kind),
              evidence,
            ).toEqual(original.map(({ kind }) => kind));
            original.forEach((source, row) => {
              const target = rendered[row];
              if (!target) throw new Error(`Missing ${evidence}`);
              for (const field of ['x', 'y', 'cx', 'cy', 'r', 'width', 'height'] as const) {
                if (source.geometry[field] === undefined || target.geometry[field] === undefined)
                  continue;
                const drift =
                  source.kind === 'text' && id === 'states' && part.startsWith('s') ? 3 : 0.01;
                expect(
                  Math.abs(Number(target.geometry[field]) - Number(source.geometry[field])),
                  `${evidence} ${field}`,
                ).toBeLessThanOrEqual(drift);
              }
              if (source.kind === 'path')
                expect(numericPath(target.geometry['d'] ?? ''), evidence).toEqual(
                  numericPath(source.geometry['d'] ?? ''),
                );
              if (source.kind === 'text') expect(target.text, evidence).toBe(source.text);
              if (id !== 'timeline' || part !== 'era' || index !== 2)
                expect(target.transform, evidence).toEqual(source.transform);
              if (!adapted.includes(part) && source.kind !== 'text') {
                const paint = source.kind === 'path' ? 'stroke' : 'fill';
                expect(target.paint[paint], evidence).toBe(source.paint[paint]);
              }
            });
          }
          expect(scene.shadowRoot?.querySelector('[part="caption"]')?.textContent).toBe(
            examples[id].card.say[index],
          );
        }
      } finally {
        scene.remove();
        document.fonts.delete(font);
        style.remove();
      }
    },
  );
}
