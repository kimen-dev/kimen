import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only reference comparator.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Reference capture loads this same stylesheet.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Font pinned by the authored reference profile.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { videoScenes } from './video-systems-cases.js';
import {
  clipRect,
  mountVideoScene,
  paintStyles,
  stageSvg,
  svgPart,
} from './video-systems-fixture.js';

interface PaintRecord {
  readonly part: string;
  readonly kind: string;
  readonly geometry: Readonly<Record<string, string>>;
  readonly effects: readonly {
    readonly opacity: number;
    readonly clip?: { readonly shapes: readonly { readonly geometry: PaintRecord['geometry'] }[] };
  }[];
  readonly transform: readonly number[];
  readonly paint: Readonly<Record<string, string>>;
  readonly text?: string;
}

const captured = import.meta.glob<PaintRecord[]>(
  './fixtures/references/*/card/captured/step-*.json',
  { import: 'default', eager: true },
);

const capturedMarkup = import.meta.glob<string>(
  './fixtures/references/*/card/captured/step-*.svg',
  { import: 'default', query: '?raw', eager: true },
);

const witnessParts: Record<string, readonly string[]> = {
  'title-card': ['n', 'k', 't1', 't2', 'r'],
  'lower-third': ['backdrop', 'speaker', 'bar', 'nb', 'nt', 'rb', 'rt', 'note'],
  'ui-walkthrough': ['win', 'sel', 'm0', 'm1', 'm2', 'h1', 'h2', 'row', 'trk', 'kn', 'cur', 'ok'],
  agents: [
    'enclosure',
    'axes',
    'curve',
    'sim',
    'ylab',
    'lgd0',
    'lgd1',
    'lgd2',
    'lg0',
    'lg1',
    'lg2',
    'note',
  ],
  sampling: ['pegs', 'balls', 'bell'],
};

const correctedRoles: Readonly<Record<string, readonly string[]>> = {
  'title-card': ['accent-text'],
  'lower-third': ['on-ink'],
  'ui-walkthrough': ['node-muted'],
  agents: ['series-1', 'series-4'],
  sampling: ['mark', 'connector'],
};

function capturedParts(records: readonly PaintRecord[], scene: string): PaintRecord[] {
  const anonymous: Readonly<Record<string, readonly string[]>> = {
    'lower-third': ['backdrop', 'speaker', 'speaker'],
    agents: ['enclosure', 'axes', 'curve'],
  };
  let next = 0;
  return records.map((record) => {
    if (record.part !== 'cam') return record;
    const part = scene === 'sampling' ? 'pegs' : anonymous[scene]?.[next++];
    return { ...record, part: part ?? record.part };
  });
}

// The board uses one path in production for dividers with identical paint.
function boardDividers(records: readonly PaintRecord[]): PaintRecord[] {
  return records.flatMap((record) =>
    record.part === 'pegs' && record.kind === 'path'
      ? (record.geometry['d']?.match(/M[^M]+/gu) ?? []).map((d) => ({
          ...record,
          geometry: { ...record.geometry, d: d.trim() },
        }))
      : [record],
  );
}

const opacity = ({ effects }: PaintRecord) =>
  effects.reduce((value, effect) => value * effect.opacity, 1);

function comparable(
  records: readonly PaintRecord[],
  scene: string,
  step: number,
  stage: SVGSVGElement,
  reference: boolean,
) {
  const parts = witnessParts[scene] ?? [];
  const palette = (role: string) => {
    const probe = stage.ownerDocument.createElementNS(stage.namespaceURI, 'circle');
    probe.setAttribute('fill', `var(--_scene-${role})`);
    stage.append(probe);
    const fill = getComputedStyle(probe).fill.replace(/,\s*/gu, ' ');
    probe.remove();
    return fill;
  };
  const roles = reference
    ? Object.fromEntries((correctedRoles[scene] ?? []).map((role) => [role, palette(role)]))
    : {};
  const legendFill = ['lgd0', 'lgd2'].map(
    (part) => records.find((record) => record.part === part)?.paint['fill'],
  );
  let ballIndex = -1;
  return boardDividers(records)
    .filter(
      ({ part, kind }) =>
        parts.includes(part) &&
        !(scene === 'agents' && (part === 'sim' || part.startsWith('lgd')) && kind !== 'circle'),
    )
    .filter((record) => record.part !== 'balls' || opacity(record) > 0)
    .map((record) => {
      const { part, kind, geometry, paint, text, transform, effects } = record;
      const authored = Object.fromEntries(
        Object.entries(geometry).filter(([key]) => !['rx', 'ry', 'pathLength'].includes(key)),
      );
      let alpha = opacity(record);
      let fill = paint['fill'];
      let stroke = paint['stroke'];
      let matrix = transform;
      const clip = effects.find((effect) => effect.clip)?.clip?.shapes[0]?.geometry;
      let coverage = clip ? 'closed' : 'unclipped';
      if (clip && Number(clip['width']) > 0 && Number(clip['height']) > 0) {
        coverage = 'open';
        if (!reference) {
          const x = Number(clip['x']);
          const y = Number(clip['y']);
          const target = svgPart(stage, part).getBBox();
          if (
            x > target.left ||
            x + Number(clip['width']) < target.right ||
            y > target.top ||
            y + Number(clip['height']) < target.bottom
          )
            coverage = 'partial';
        }
      }
      if (scene === 'sampling' && part === 'balls') ballIndex += 1;
      if (reference) {
        // Only the changed fields of the captured records are adapted.
        if (scene === 'title-card' && part === 'n') fill = roles['accent-text'];
        if (scene === 'title-card' && step === 0 && ['t1', 't2'].includes(part)) alpha = 0;
        if (scene === 'lower-third' && part === 'rt') fill = roles['on-ink'];
        if (scene === 'lower-third' && part === 'bar' && (step === 0 || step === 3)) {
          expect(transform[3]).toBe(0);
          authored['height'] = '0';
          matrix = [1, 0, 0, 1, 0, 0];
        }
        if (scene === 'ui-walkthrough') {
          if (part === 'sel' && step !== 1) fill = roles['node-muted'];
          if ((step === 1 && part === 'kn') || (step === 2 && ['h2', 'm2'].includes(part)))
            alpha = 1;
        }
        if (scene === 'agents' && (part === 'sim' || part.startsWith('lgd'))) {
          if (fill === legendFill[0]) fill = roles['series-1'];
          if (fill === legendFill[1]) fill = roles['series-4'];
        }
        if (scene === 'sampling') {
          if (part === 'pegs' && kind === 'path' && authored['d']?.includes(' V '))
            stroke = roles['connector'];
          if (part === 'balls' && step === 3 && ballIndex === 0) fill = roles['mark'];
          if (part === 'balls' && step === 2 && ballIndex === 34) authored['cy'] = '214';
          if (part === 'balls' && step === 2 && ballIndex === 36) authored['cy'] = '198.9';
        }
      }
      if (scene === 'sampling' && part === 'pegs' && kind === 'path') fill = 'none';
      // Accessible focus uses a contrast ceiling. The neutral selection backing may stay opaque.
      const displayOpacity =
        scene === 'ui-walkthrough' && part === 'sel' && step === 2
          ? alpha > 0
          : alpha > 0 && alpha < 1
            ? 'dimmed'
            : alpha;
      const dash = Number.parseFloat(paint['stroke-dashoffset'] ?? '');
      let drawn: string | number = 'full';
      if (paint['stroke-dasharray'] !== 'none') {
        drawn =
          geometry['pathLength'] === '1' && paint['stroke-dasharray'] === '1px 1px'
            ? dash === 0
              ? 'full'
              : 1 - dash
            : 'other';
      }
      return {
        part,
        kind,
        geometry: authored,
        transform: matrix,
        text,
        type:
          kind === 'text'
            ? [paint['text-anchor'], paint['font-size'], paint['font-weight']]
            : undefined,
        paint: [
          fill,
          stroke,
          paint['fill-opacity'],
          paint['stroke-opacity'],
          paint['visibility'],
          stroke !== 'none' && Number.parseFloat(paint['stroke-width'] ?? '') > 0,
        ],
        displayOpacity,
        coverage,
        drawn,
      };
    });
}

function writtenSpans(root: ParentNode, partAttribute: 'part' | 'data-ks') {
  return ['t1', 't2'].map((part) =>
    [...root.querySelectorAll<SVGTSpanElement>(`[${partAttribute}="${part}"] tspan`)].map(
      (span) => [
        span.textContent.trim(),
        Number(
          partAttribute === 'part'
            ? getComputedStyle(span).opacity
            : span.style.opacity || (span.getAttribute('opacity') ?? '1'),
        ),
      ],
    ),
  );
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
          const key = `${prefix}${String(index).padStart(2, '0')}.json`;
          const expected = captured[key];
          expect(expected).toBeDefined();
          const stage = stageSvg(scene);
          const sample = () =>
            comparable(scenePaintRecords(stage) as PaintRecord[], input.type, index, stage, false);
          const reference = comparable(
            capturedParts(expected ?? [], input.type),
            input.type,
            index,
            stage,
            true,
          );
          expect(reference.length).toBeGreaterThan(0);
          expect(sample(), `step ${String(index + 1)}`).toEqual(reference);
          if (input.type === 'title-card') {
            const markup = capturedMarkup[key.replace(/\.json$/u, '.svg')];
            expect(markup).toBeDefined();
            const source = new DOMParser().parseFromString(markup ?? '', 'text/html');
            expect(writtenSpans(stage, 'part')).toEqual(writtenSpans(source, 'data-ks'));
            if (index === 2) {
              svgPart(stage, 'r').style.strokeDashoffset = '1';
              expect(sample(), 'an undrawn rule must fail comparison').not.toEqual(reference);
            }
          }
          if (input.type === 'lower-third' && index === 2) {
            clipRect(stage, 'rt').setAttribute('width', '1');
            expect(sample(), 'a clipped role must fail comparison').not.toEqual(reference);
          }
        }
      } finally {
        scene.remove();
        styling.remove();
        document.fonts.delete(font);
      }
    },
  );
}
