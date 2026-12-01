import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';

import { defineCustomElements } from '../loader/index.js';
import { examples } from './code-ai-cases.js';
import { mountCodeAi } from './code-ai-scene-fixture.js';

interface Profile {
  readonly times: readonly number[];
  readonly locale: string;
}

interface Record {
  readonly part: string;
  readonly kind: string;
  readonly transform: readonly number[];
  readonly geometry: Readonly<{ x?: string; y?: string; width?: string; height?: string }>;
  readonly effects: readonly { opacity: number }[];
  readonly text?: string;
}

const profiles = import.meta.glob<Profile>('./fixtures/references/*/card/profile.json', {
  import: 'default',
  eager: true,
});
const captured = import.meta.glob<readonly Record[]>(
  './fixtures/references/*/card/captured/step-*.json',
  { import: 'default', eager: true },
);

const geometryParts = {
  'code-morph': ['ta', 'tb', 'pn'],
  trace: ['code', 'vars', 'outb'],
  'call-stack': ['f0', 'f1', 'f2', 'f3'],
  sorting: ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
  'token-stream': ['ab0', 'ab1', 'ab2', 'ab3', 'bb0', 'bb1', 'bb2', 'bb3'],
  'agent-loop': ['u', 'call', 'res', 'ans', 'mo', 'to'],
} as const;

const textParts = {
  'code-morph': ['ta', 'tb', 'a', 'b', 'c', 'd', 'e', 'n1', 'n2', 'n3'],
  trace: ['lc0', 'lc1', 'lc2', 'lc3', 'lc4', 'vh', 'vt', 'vp', 'oh', 'out'],
  'call-stack': ['c0', 'c1', 'c2', 'c3', 'f0', 'f1', 'f2', 'f3', 'sh', 'res'],
  sorting: ['t0', 't1', 't2', 't3', 't4', 't5', 't6'],
  'token-stream': [
    'pr',
    'w1',
    'w2',
    'nh',
    'note',
    'av0',
    'av1',
    'av2',
    'av3',
    'bv0',
    'bv1',
    'bv2',
    'bv3',
  ],
  'agent-loop': ['u', 'call', 'res', 'cl', 'rl', 'anst', 'mo', 'to', 'cl2', 'rl2', 'note'],
} as const;

const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });

beforeAll(async () => {
  await defineCustomElements();
  document.fonts.add(await font.load());
});
afterEach(() => {
  document.body.replaceChildren();
});

const visible = (records: readonly Record[], part: string, kind: string) =>
  records.filter(
    (row) =>
      row.part.toLowerCase() === part &&
      row.kind === kind &&
      row.effects.every(({ opacity }) => opacity >= 0.97),
  );

function box(row: Record): readonly number[] {
  return [
    Number.parseFloat(row.geometry.x ?? '0') * (row.transform[0] ?? 1) + (row.transform[4] ?? 0),
    Number.parseFloat(row.geometry.y ?? '0') * (row.transform[3] ?? 1) + (row.transform[5] ?? 0),
    Number.parseFloat(row.geometry.width ?? '0') * (row.transform[0] ?? 1),
    Number.parseFloat(row.geometry.height ?? '0') * (row.transform[3] ?? 1),
  ];
}

const joinedText = (rows: readonly Record[]) =>
  rows
    .map(({ text }) => text ?? '')
    .join(' ')
    .replace(/\s+/gu, ' ')
    .trim();

for (const example of examples) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `${example.type} preserves card-size landmarks at each step end`,
    async (context) => {
      const directory = `./fixtures/references/${example.type}/card`;
      const profile = profiles[`${directory}/profile.json`];
      if (!profile) throw new Error('Missing authored reference profile');
      const files = Object.keys(captured).filter((file) =>
        file.startsWith(`${directory}/captured/`),
      );
      if (files.length === 0 && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(files).toHaveLength(profile.times.length);
      const style = document.createElement('style');
      style.textContent =
        base + `ki-scene-${example.type} { --ki-scene-font-body: "Instrument Sans"; }`;
      document.body.append(style);
      const scene = await mountCodeAi(example);
      scene.setAttribute('locale', profile.locale);
      scene.motion = 'full';
      for (const [index, time] of profile.times.entries()) {
        await scene.seek(time);
        const svg = scene.shadowRoot?.querySelector('svg');
        if (!svg) throw new Error('Missing rendered stage');
        const reference =
          captured[`${directory}/captured/step-${String(index).padStart(2, '0')}.json`];
        if (!reference) throw new Error('Missing captured step');
        const actual = scenePaintRecords(svg) as unknown as readonly Record[];
        let checked = 0;
        for (const id of geometryParts[example.type]) {
          const [expected] = visible(reference, id, 'rect');
          const [received] = visible(actual, id, 'rect');
          expect(Boolean(received), `step ${String(index)} part ${id}`).toBe(Boolean(expected));
          if (!received || !expected) continue;
          const expectedBox = box(expected);
          box(received).forEach((value, dimension) => {
            expect(value, id).toBeCloseTo(expectedBox[dimension] ?? 0, 0);
          });
          checked += 1;
        }
        for (const id of textParts[example.type]) {
          const expected = joinedText(visible(reference, id, 'text'));
          const received = joinedText(visible(actual, id, 'text'));
          expect(received, `step ${String(index)} text ${id}`).toBe(expected);
          if (expected) checked += 1;
        }
        expect(checked).toBeGreaterThan(0);
      }
    },
  );
}
