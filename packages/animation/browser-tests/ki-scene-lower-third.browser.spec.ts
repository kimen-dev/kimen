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

const long = 'W'.repeat(60);
const arabic = 'مرحبا'.repeat(12);
const nameAndRole = [
  ['nt', 'nb'],
  ['rt', 'rb'],
] as const;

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
    const fullyRevealed = (id: string) => {
      const rect = clipRect(svg, id);
      const width = Number(rect.getAttribute('width'));
      return (
        width > 0 && Number(rect.getAttribute('x')) + width >= svgPart(svg, id).getBBox().right
      );
    };
    return [
      Number(svgPart(svg, 'bar').getAttribute('height')),
      fullyRevealed('nt'),
      fullyRevealed('rt'),
    ];
  },
  beats: [
    [0, false, false],
    [66, true, false],
    [66, true, true],
    [0, false, false],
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
          expectInside(textDrawing(svg, label).getBBox(), [
            box.left,
            box.top,
            box.right,
            box.bottom,
          ]);
          expectInside(box, [46, 250, 306, 316]);
          expect(Number(clipRect(svg, label).getAttribute('width'))).toBeGreaterThan(0);
        }
      }
      if (data && typeof data === 'object' && 'note' in data) {
        const note = textDrawing(svg, 'note').getBBox();
        const silhouette = svgPart(svg, 'speaker').getBBox();
        expectInside(note, [534, 316, 626, 360]);
        expect(note.left).toBeGreaterThan(silhouette.right + 1);
      } else {
        expect(svg.querySelector('[part="note"]')).toBeNull();
      }
    },
  },
  invalidData: { name: 7, color: 'red' },
  paths: ['data.color', 'data.name', 'data.role', 'say'],
  part: { id: 'nb', neighbor: 'rb', token: '--ki-scene-node', property: 'fill' },
});
