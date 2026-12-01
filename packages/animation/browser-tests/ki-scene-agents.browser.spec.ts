// @spec:273-scenes-video-systems
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-agents.js';
import input from './fixtures/references/agents/card/spec.json';
import {
  expectInside,
  runVideoSceneContract,
  svgPart,
  textDrawing,
} from './video-systems-fixture.js';
import { sceneEdges } from './video-systems-observations.js';

const long = 'W'.repeat(60);
const arabic = 'مرحبا'.repeat(12);

runVideoSceneContract({
  input,
  name: 'Agent simulation',
  define: defineCustomElement,
  starts: [0, 1.8, 3.4, 6.2],
  ends: [1.799, 3.399, 6.199, 9.2],
  title: {
    playback: 'S22 plays the authored narration to completion',
    geometry: 'S23 fits fifty agents and three legend labels inside the stage',
    invalid: 'S24 reports all errors and clears an invalid replacement',
    reduced: 'S25 shows the full end of every cue under reduced motion',
    keyboard: 'S26 advances using keyboard focus',
    accessible: 'S27 exposes its name and live caption',
    theme: 'S28 restyles one painted part',
  },
  beat(svg) {
    const shape = (part: Element) => part.querySelector('path')?.getAttribute('d');
    const agents = [...svgPart(svg, 'sim').children].map(shape);
    const legend = ['lgd0', 'lgd1', 'lgd2'].map((id) => shape(svgPart(svg, id)));
    const end = svgPart(svg, 'curve').getAttribute('d')?.split('L').at(-1)?.split(' ');
    return [
      new Set(legend).size,
      legend.map((glyph) => agents.filter((mark) => mark === glyph).length),
      end?.map(Number),
    ];
  },
  beats: [
    [3, [50, 0, 0], [444.7, 289]],
    [3, [42, 8, 0], [477.3, 185.5]],
    [3, [29, 13, 8], [534.5, 122.2]],
    [3, [26, 1, 23], [610, 276.9]],
  ],
  geometry: {
    variants: [
      { data: { chart: long, legend: [long, long, long], note: long } },
      { data: { chart: arabic, legend: [arabic, arabic, arabic], note: arabic }, rtl: true },
      { data: { chart: long, legend: [long, long, long] } },
    ],
    check(svg, _step, data) {
      const enclosure = svgPart(svg, 'enclosure').getBBox();
      expectInside(enclosure, [44, 44, 376, 316]);
      const agents = svgPart(svg, 'sim').querySelectorAll('circle');
      expect(agents).toHaveLength(50);
      agents.forEach((dot) => {
        expectInside(dot.getBBox(), sceneEdges(enclosure));
      });
      expect(svg.querySelectorAll('[part^="lg"] text')).toHaveLength(3);
      expectInside(textDrawing(svg, 'ylab').getBBox(), [419, 31, 611, 60]);
      for (const [index, [start, end]] of [
        [62, 124],
        [140, 232],
        [248, 370],
      ].entries()) {
        expectInside(textDrawing(svg, `lg${String(index)}`).getBBox(), [
          start ?? 0,
          321,
          end ?? 0,
          352,
        ]);
      }
      if (data && typeof data === 'object' && 'note' in data) {
        expectInside(textDrawing(svg, 'note').getBBox(), [391, 329, 627, 360]);
      } else {
        expect(svg.querySelector('[part="note"]')).toBeNull();
      }
    },
  },
  invalidData: { legend: ['Healthy', 'Infected'], chart: 7, note: 73 },
  paths: ['data.chart', 'data.legend', 'data.note', 'say'],
  part: { id: 'curve', neighbor: 'axes', token: '--ki-scene-negative', property: 'stroke' },
});
