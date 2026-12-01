// @spec:273-scenes-video-systems
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-ui-walkthrough.js';
import input from './fixtures/references/ui-walkthrough/card/spec.json';
import {
  expectInside,
  runVideoSceneContract,
  stageBounds,
  svgPart,
  textDrawing,
} from './video-systems-fixture.js';

const long = 'W'.repeat(60);
const arabic = 'مرحبا'.repeat(12);
const withLabel = (label: string) => ({
  menu: [label, label, label],
  screens: [label, label],
  setting: label,
  done: label,
});

runVideoSceneContract({
  input,
  name: 'UI walkthrough',
  define: defineCustomElement,
  starts: [0, 1.6, 3.8, 6.2],
  ends: [1.599, 3.799, 6.199, 8.6],
  title: {
    playback: 'S15 plays the authored narration to completion',
    geometry: 'S16 keeps the menu and the final screen labels inside the stage',
    invalid: 'S17 reports all errors and clears an invalid replacement',
    reduced: 'S18 shows the full end of every cue under reduced motion',
    keyboard: 'S19 advances using keyboard focus',
    accessible: 'S20 exposes its name and live caption',
    theme: 'S21 restyles one painted part',
  },
  beat(svg) {
    const track = svgPart(svg, 'trk');
    const knob = svgPart(svg, 'kn');
    const opacity = (part: string) => Number(getComputedStyle(svgPart(svg, part)).opacity);
    return [
      svgPart(svg, 'cur').getAttribute('transform'),
      opacity('h1'),
      opacity('h2'),
      opacity('row'),
      opacity('trk'),
      opacity('kn'),
      knob.getAttribute('cx'),
      knob.getAttribute('transform'),
      track.style.fill,
      opacity('ok'),
    ];
  },
  beats: [
    ['translate(430 290)', 1, 0, 0, 0, 0, '514', 'translate(0 0)', 'var(--_scene-connector)', 0],
    ['translate(112 156)', 0, 1, 1, 1, 1, '514', 'translate(0 0)', 'var(--_scene-connector)', 0],
    ['translate(522 150)', 0, 1, 1, 1, 1, '514', 'translate(24 0)', 'var(--_scene-accent)', 0],
    ['translate(522 150)', 0, 1, 1, 1, 1, '514', 'translate(24 0)', 'var(--_scene-accent)', 1],
  ],
  geometry: {
    variants: [{ data: withLabel(long) }, { data: withLabel(arabic), rtl: true }],
    check(svg, step) {
      expect(svg.querySelectorAll('[part^="m"] text')).toHaveLength(3);
      for (let index = 0; index < 3; index += 1) {
        const y = 94 + index * 32;
        const label = textDrawing(svg, `m${String(index)}`);
        expectInside(label.getBBox(), [81, y - 19, 192, y + 9]);
      }
      const heading = textDrawing(svg, step === 0 ? 'h1' : 'h2');
      expectInside(heading.getBBox(), [223, 66, 570, 111]);
      expectInside(heading.getBoundingClientRect(), stageBounds(svg));
      if (step === 1)
        expect(svgPart(svg, 'cur').getAttribute('transform')).toBe('translate(112 156)');
      if (step > 0) {
        const row = textDrawing(svg, 'row');
        expectInside(row.getBBox(), [223, 132, 490, 166]);
        expectInside(row.getBoundingClientRect(), stageBounds(svg));
      }
      if (step >= 2) {
        expect(svgPart(svg, 'cur').getAttribute('transform')).toBe('translate(522 150)');
        expectInside(svgPart(svg, 'trk').getBoundingClientRect(), stageBounds(svg));
      }
      if (step === 3) {
        expectInside(textDrawing(svg, 'ok').getBBox(), [223, 168, 570, 199]);
      }
    },
  },
  invalidData: {
    ...input.data,
    menu: ['Home', 'Settings'],
    screens: ['One', 'Two', 'Three'],
    setting: 23,
  },
  paths: ['data.menu', 'data.screens', 'data.setting', 'say'],
  part: { id: 'trk', neighbor: 'kn', token: '--ki-scene-accent', property: 'fill' },
});
