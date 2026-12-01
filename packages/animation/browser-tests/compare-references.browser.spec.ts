import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineAllComponents } from 'virtual:kimen-component-registrations';

import type { PaintRole } from '../src/engine/stage.js';
import { sceneContrastLimit } from '../src/player/scene-contrast.js';
import { mountCompare, stageSvg, stylesheet } from './compare-fixture.js';
import {
  type Paint,
  comparePaintOrder,
  comparePaintOpacity,
  compareRankingWidth,
  paintOpacity,
  referencePart,
} from './compare-reference-paint.js';
import { samples } from './compare-samples.js';

const profiles = import.meta.glob<{ times: number[]; requiredParts: string[] }>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/profile.json',
  { import: 'default', eager: true },
);
const frames = import.meta.glob<Paint[]>(
  './fixtures/references/{before-after,quadrant,ranking,slope,venn,versus}/*/captured/step-*.json',
  { import: 'default', eager: true },
);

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

function compare(
  scene: string,
  svg: SVGSVGElement,
  actual: readonly Paint[],
  reference: readonly Paint[],
  focusOpacity: number,
): void {
  comparePaintOrder(actual, reference);
  const limit = sceneContrastLimit(svg);
  for (const [index, expected] of reference.entries()) {
    const id = referencePart(expected.part);
    const item = actual[index];
    const label = `${scene} ${id} ${expected.kind}`;
    if (!item) throw new Error(`Missing ordered paint for ${label}`);
    expect(visible(item), label).toBe(visible(expected));
    const opacity = paintOpacity(expected);
    let normalized = opacity;
    const mayDim =
      (scene === 'before-after' && /^(?:tt|l[0-5])$/u.test(id)) ||
      (scene === 'slope' && /^(?:l|p|q|tl|tr)[0-5]$/u.test(id)) ||
      (scene === 'quadrant' && /^(?:q[1-3]|[dt][2-5])$/u.test(id));
    if (opacity > 0 && opacity < 1 && mayDim) {
      // The focused scenes use the resolved Kimen dim token and contrast floor.
      const owner = svg.querySelector<SVGElement>(`[part="${id}"]`);
      if (!owner) throw new Error(`Missing dimmed part ${id}`);
      const role: PaintRole = item.kind === 'path' ? 'connector' : 'mark';
      normalized = Math.max(focusOpacity, limit(owner, role));
    }
    comparePaintOpacity(item, normalized);
    expect(
      item.effects.flatMap(({ clip }) => (clip ? [clip] : [])),
      label,
    ).toEqual(expected.effects.flatMap(({ clip }) => (clip ? [clip] : [])));

    if (scene === 'venn' && id === 'co-line' && visible(expected)) {
      // The card's callout connector gains the foundation arrowhead.
      expect(item.marker).toMatchObject({
        kind: 'marker',
        geometry: {
          viewBox: '0 0 10 10',
          refX: '8.5',
          refY: '5',
          markerWidth: '7',
          markerHeight: '7',
          orient: 'auto-start-reverse',
        },
        shapes: [
          {
            kind: 'path',
            geometry: { d: 'M 0 0 L 10 5 L 0 10 Z' },
            paint: { fill: item.paint['stroke'] },
          },
        ],
      });
    } else {
      expect(item.marker, label).toEqual(expected.marker);
    }
    if (!visible(expected)) continue;

    const strokeChanged =
      (scene === 'slope' && id === 'l4') || (scene === 'quadrant' && ['dv', 'dh'].includes(id));
    const subject = scene === 'before-after' && id === 'bt';
    const changedWitness = scene === 'slope' && /^(?:p|q|tl|tr)4$/u.test(id);
    if (subject) {
      const glyphs = svg.querySelector<SVGTextElement>('[part="bt"] text');
      const ink = expected.transform[4] === 0 ? 'on-ink' : 'on-accent';
      expect(glyphs?.style.fill, label).toBe(`var(--_scene-${ink})`);
    } else if (!changedWitness) {
      expect(item.paint['fill'], label).toBe(expected.paint['fill']);
    }
    const plainCallout = scene === 'venn' && id === 'co';
    if (!strokeChanged)
      expect(item.paint['stroke'], label).toBe(plainCallout ? 'none' : expected.paint['stroke']);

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
      if (scene === 'ranking' && /^b\d+$/u.test(id)) {
        compareRankingWidth(
          width(item),
          Number(expected.geometry['width']),
          Number(expected.transform[0]),
          label,
        );
      } else {
        expect(width(item), label).toBeCloseTo(width(expected), 2);
      }
      expect(item.geometry['height'], label).toBe(expected.geometry['height']);
    } else if (expected.kind === 'circle') {
      expect(item.geometry['r'], label).toBe(expected.geometry['r']);
    }
  }
}

for (const [path, sample] of samples) {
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
          const css = getComputedStyle(scene);
          const dim =
            css.getPropertyValue('--ki-scene-dim') ||
            css.getPropertyValue('--ki-motion-narrative-dim');
          compare(sample.type, stageSvg(scene), actual, reference, 1 - (Number(dim) || 0.72));
        }
      } finally {
        styles.remove();
        scene.remove();
        document.fonts.delete(font);
      }
    },
  );
}
