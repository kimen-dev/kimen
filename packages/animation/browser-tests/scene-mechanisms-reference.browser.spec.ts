import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser paint comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser font fixture.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { stepEnd } from '../src/player/player-clock.js';
import { caption } from './fixture.js';
import { mountScene, stage, stylesheet, tokenCss } from './mechanisms-browser.js';
import { cases } from './mechanisms-cases.js';

interface PaintRecord {
  part: string;
  kind: string;
  paint: Record<string, string>;
  geometry: Record<string, string>;
  effects: readonly { opacity: number }[];
  transform: readonly number[];
  marker?: unknown;
  text?: string;
}

const captured = import.meta.glob<readonly PaintRecord[]>(
  './fixtures/references/{flow,cycle,exchange,causal-chain,funnel}/*/captured/step-*.json',
  { import: 'default', eager: true },
);

const isNodePart = (id: string, part: string) => {
  if (id === 'flow') return ['o', 'd', 'r', 'f', 'c'].includes(part);
  if (id === 'exchange') return /^a\d$/u.test(part);
  return id === 'causal-chain' || id === 'cycle' ? /^(n\d|r|rt)$/u.test(part) : false;
};

function paintChanged(id: string, part: string, step: number): boolean {
  // Focus is contrast-clamped. The adjacent accents also move on when a cue changes.
  if (id === 'flow') return (step === 2 || step === 3) && part === 'd';
  if (id === 'exchange') return /^m[1-3]t?$/u.test(part);
  if (id === 'causal-chain') return /^(a\d|n\d|rt|l[12])$/u.test(part);
  return false;
}

function project(
  records: readonly PaintRecord[],
  parts: ReadonlySet<string>,
  id: string,
  step: number,
) {
  const partName = (part: string) =>
    id === 'causal-chain' ? ({ R: 'r', Rt: 'rt-label' }[part] ?? part) : part;
  return records
    .flatMap((record) => {
      const part = partName(record.part);
      if (
        !parts.has(part) ||
        record.effects.some(({ opacity }) => opacity < 0.01) ||
        record.paint['stroke-opacity'] === '0' ||
        Number(record.paint['stroke-dashoffset']?.replace(/px$/u, '')) >= 1 ||
        record.transform[0] === 0
      )
        return [];
      const { x, y, width, height, d, points, r, rx } = record.geometry;
      const text = record.kind === 'text';
      const node = isNodePart(id, part);
      const decision = id === 'flow' && part === 'd' && !text;
      const geometry = decision
        ? (points ?? d)?.match(/[-\d.]+/gu)
        : text
          ? [x, node ? undefined : y]
          : record.kind === 'rect'
            ? [x, y, width, height, rx]
            : record.kind === 'circle'
              ? [r, ...record.transform.slice(4)]
              : d?.replace(/[ ,]+/gu, '');
      const shape = decision ? 'diamond' : record.kind;
      return [
        {
          part,
          shape,
          geometry,
          ...(text ? { text: record.text?.replace(/\s+(?=%$)/u, '') } : {}),
          ...(!paintChanged(id, part, step) && {
            fill: record.paint['fill'],
            stroke: record.paint['stroke'],
          }),
          ...(record.marker ? { arrow: true } : {}),
        },
      ];
    })
    .sort((a, b) => a.part.localeCompare(b.part) || a.shape.localeCompare(b.shape));
}

for (const { descriptor, define, input, profile, directory } of cases) {
  it.skipIf(!navigator.userAgent.includes('Chrome/'))(
    `matches the authored ${descriptor.name} step ends`,
    async (context) => {
      const frames = profile.times.map(
        (_, index) => captured[`${directory}/captured/step-${String(index).padStart(2, '0')}.json`],
      );
      if (frames.every((frame) => frame === undefined) && !(await commands.referenceGateArmed())) {
        context.skip('Reference capture pending on a browser-capable checkout');
        return;
      }
      expect(frames).not.toContain(undefined);
      const schedule = sceneSchedule(descriptor, input.data);
      const tag = `ki-scene-${descriptor.id}`;
      stylesheet(tokenCss + `${tag} { --ki-scene-font-body: "Instrument Sans"; }`);
      const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
      document.fonts.add(await font.load());
      define();
      const scene = await mountScene(descriptor.id, input);
      scene.lang = profile.locale;
      const parts = new Set(
        profile.requiredParts.map((part) => ({ R: 'r', Rt: 'rt-label' })[part] ?? part),
      );
      try {
        for (const [index, frame] of frames.entries()) {
          if (!frame) throw new Error('Missing captured frame');
          await scene.seek(stepEnd(schedule, index));
          expect(caption(scene)).toBe(input.say[index]);
          const live = scenePaintRecords(stage(scene)) as PaintRecord[];
          expect(project(live, parts, descriptor.id, index)).toEqual(
            project(frame, parts, descriptor.id, index),
          );
        }
      } finally {
        document.body.replaceChildren();
        document.fonts.delete(font);
      }
    },
  );
}
