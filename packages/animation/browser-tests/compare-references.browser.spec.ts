import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineAllComponents } from 'virtual:kimen-component-registrations';

import { type CompareSample, mountCompare, stageSvg, stylesheet } from './compare-fixture.js';

interface Paint {
  readonly part: string;
  readonly kind: string;
  readonly geometry: Readonly<Record<string, string>>;
  readonly effects: readonly { readonly opacity: number }[];
  readonly transform: readonly number[];
  readonly paint: Readonly<Record<string, string>>;
  readonly text?: string;
}
const samples = import.meta.glob<CompareSample>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/spec.json',
  { import: 'default', eager: true },
);
const profiles = import.meta.glob<{ times: number[]; requiredParts: string[] }>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/profile.json',
  { import: 'default', eager: true },
);
const frames = import.meta.glob<Paint[]>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/captured/step-*.json',
  { import: 'default', eager: true },
);

const aliases: Record<string, string> = {
  A: 'a-outline',
  B: 'b-outline',
  lensA: 'lens',
  tA: 'ta',
  tB: 'tb',
  'co-l': 'co-line',
};
const part = (name: string) => aliases[name] ?? name.toLowerCase();
function visible(record: Paint): boolean {
  const hiddenStroke =
    record.kind === 'path' &&
    record.paint['fill'] === 'none' &&
    record.geometry['pathLength'] === '1' &&
    Number.parseFloat(record.paint['stroke-dashoffset'] ?? '0') >= 0.999;
  return !hiddenStroke && record.effects.every(({ opacity }) => opacity > 0.001);
}
const numbers = (path: string) => path.match(/[a-df-z]|-?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/giu);

function scenePosition(record: Paint): number[] {
  const values = record.geometry;
  const [a = 1, , , d = 1, tx = 0, ty = 0] = record.transform.map(Number);
  const x = Number(values['x'] ?? values['cx']);
  const y = Number(values['y'] ?? values['cy']);
  return [a * x + tx, d * y + ty];
}

function compare(scene: string, actual: readonly Paint[], reference: readonly Paint[]): void {
  for (const expected of reference) {
    const id = part(expected.part);
    const item = actual.find((record) => record.part === id && record.kind === expected.kind);
    const label = `${scene} ${id} ${expected.kind}`;
    expect(item, label).toBeDefined();
    if (!item) continue;
    expect(visible(item), label).toBe(visible(expected));
    if (!visible(expected)) continue;

    const paintChanged =
      (scene === 'slope' && /^(?:l|p|q|tl|tr)4$/u.test(id)) ||
      (scene === 'quadrant' && ['dv', 'dh'].includes(id)) ||
      (scene === 'before-after' && id === 'bt');
    if (!paintChanged) {
      expect(item.paint['fill'], label).toBe(expected.paint['fill']);
      expect(item.paint['stroke'], label).toBe(expected.paint['stroke']);
    }

    if (expected.kind === 'path') {
      expect(numbers(item.geometry['d'] ?? ''), label).toEqual(
        numbers(expected.geometry['d'] ?? ''),
      );
      expect(item.transform, label).toEqual(expected.transform);
      continue;
    }
    const position = scenePosition(item);
    const referencePosition = scenePosition(expected);
    expect(position[0], label).toBeCloseTo(referencePosition[0] ?? 0, 0);
    // Fitted label baselines can shift slightly with the body metrics.
    expect(Math.abs((position[1] ?? 0) - (referencePosition[1] ?? 0)), label).toBeLessThanOrEqual(
      expected.kind === 'text' ? 2 : 0.1,
    );
    if (expected.kind === 'text') {
      expect(item.text?.replace(/\s+/gu, ' '), label).toBe(expected.text?.replace(/\s+/gu, ' '));
      expect(item.paint['text-anchor'], label).toBe(expected.paint['text-anchor']);
    } else if (expected.kind === 'rect') {
      // The former left-origin scale and the width tween paint the same bar.
      const width = (record: Paint) =>
        Number(record.geometry['width']) * Number(record.transform[0]);
      expect(width(item), label).toBeCloseTo(width(expected), 2);
      expect(item.geometry['height'], label).toBe(expected.geometry['height']);
    } else if (expected.kind === 'circle') {
      expect(item.geometry['r'], label).toBe(expected.geometry['r']);
    }
  }
}

for (const [path, sample] of Object.entries(samples)) {
  const directory = path.slice(0, -'spec.json'.length);
  const profile = profiles[`${directory}profile.json`];
  if (!profile) throw new Error(`Missing reference profile for ${sample.type}`);

  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `matches the authored ${sample.type} step ends`,
    async (context) => {
      const captures = Object.keys(frames).filter((key) => key.startsWith(`${directory}captured/`));
      if (!captures.length && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(captures).toHaveLength(profile.times.length);
      const styles = stylesheet(
        base + `\nki-scene-${sample.type} { --ki-scene-font-body: "Instrument Sans"; }`,
      );
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      defineAllComponents();
      const scene = await mountCompare(sample);
      try {
        for (const [index, time] of profile.times.entries()) {
          await scene.seek(time);
          const reference =
            frames[`${directory}captured/step-${String(index).padStart(2, '0')}.json`];
          if (!reference) throw new Error(`Missing capture at ${String(time)} seconds`);
          const actual = scenePaintRecords(stageSvg(scene)) as readonly Paint[];
          expect(scene.shadowRoot?.querySelector('[part="caption"]')?.textContent).toBe(
            sample.say[index],
          );
          expect(new Set(actual.map((record) => record.part))).toEqual(
            new Set(reference.map((record) => part(record.part))),
          );
          compare(sample.type, actual, reference);
        }
      } finally {
        styles.remove();
        scene.remove();
        document.fonts.delete(font);
      }
    },
  );
}
