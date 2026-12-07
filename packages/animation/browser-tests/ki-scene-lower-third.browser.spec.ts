// @spec:273-scenes-video-systems
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-lower-third.js';
import input from './fixtures/references/lower-third/card/spec.json';
import {
  clipRect,
  expectInside,
  runVideoSceneContract,
  svgPart,
  textDrawing,
} from './video-systems-fixture.js';
import { clipCoverage, sceneEdges } from './video-systems-observations.js';

const long = 'W'.repeat(60);
const arabic = 'مرحبا'.repeat(12);
const nameAndRole = [
  ['nt', 'nb'],
  ['rt', 'rb'],
] as const;

function coverage(svg: SVGSVGElement, id: string) {
  const rect = clipRect(svg, id);
  const { x, y, width, height } = {
    x: rect.x.baseVal.value,
    y: rect.y.baseVal.value,
    width: rect.width.baseVal.value,
    height: rect.height.baseVal.value,
  };
  // An RTL reveal mirrors its mask, so read the edge the mask paints.
  const mirrored = (rect.transform.baseVal.consolidate()?.matrix.a ?? 1) < 0;
  return clipCoverage(
    { x: mirrored ? -x - width : x, y, width, height },
    svgPart(svg, id).getBBox(),
  );
}

runVideoSceneContract({
  input,
  name: 'Lower third',
  define: defineCustomElement,
  starts: [0, 1.6, 3.2, 5.8],
  ends: [1.599, 3.199, 5.799, 7.4],
  title: {
    playback: 'S8 plays the authored narration to completion',
    geometry: 'S9 fits the name and role over the speaker with a source note',
    invalid: 'S10 reports all errors and clears an invalid replacement',
    reduced: 'S11 shows the full end of every cue under reduced motion',
    keyboard: 'S12 advances using keyboard focus',
    accessible: 'S13 exposes its name and live caption',
    theme: 'S14 restyles one painted part',
  },
  beat(svg) {
    return [
      Number(svgPart(svg, 'bar').getAttribute('height')),
      coverage(svg, 'nt'),
      coverage(svg, 'rt'),
    ];
  },
  beats: [
    [0, 'closed', 'closed'],
    [66, 'open', 'closed'],
    [66, 'open', 'open'],
    [0, 'closed', 'closed'],
  ],
  geometry: {
    variants: [
      { data: { name: long, role: long, note: long } },
      { data: { name: arabic, role: arabic, note: arabic }, rtl: true },
      { data: { name: long, role: long } },
    ],
    check(svg, step, data) {
      if (step === 1 || step === 2) {
        expectInside(svgPart(svg, 'bar').getBBox(), [40, 250, 46, 316]);
        for (const [label, bar] of nameAndRole.slice(0, step)) {
          const box = svgPart(svg, bar).getBBox();
          expectInside(textDrawing(svg, label).getBBox(), sceneEdges(box));
          expectInside(box, [46, 250, 306, 316]);
          expect(coverage(svg, label)).toBe('open');
        }
      }
      if (data && typeof data === 'object' && 'note' in data) {
        const note = textDrawing(svg, 'note').getBBox();
        const silhouette = svgPart(svg, 'speaker').getBBox();
        expectInside(note, [534, 316, 626, 360]);
        expect(note.x).toBeGreaterThan(silhouette.x + silhouette.width + 1);
      } else {
        expect(svg.querySelector('[part="note"]')).toBeNull();
      }
    },
  },
  invalidData: { name: 7, color: 'red' },
  paths: ['data.color', 'data.name', 'data.role', 'say'],
  part: { id: 'nb', neighbor: 'rb', token: '--ki-scene-node', property: 'fill' },
});
