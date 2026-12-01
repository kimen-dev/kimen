// @spec:273-scenes-video-systems
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-title-card.js';
import input from './fixtures/references/title-card/card/spec.json';
import {
  expectInside,
  runVideoSceneContract,
  svgPart,
  textDrawing,
} from './video-systems-fixture.js';
import { sceneOpacity } from './video-systems-observations.js';

const long = 'W'.repeat(60);
const arabic = 'مرحبا'.repeat(12);

runVideoSceneContract({
  input,
  name: 'Chapter card',
  define: defineCustomElement,
  starts: [0, 1.6, 3.6],
  ends: [1.599, 3.599, 6],
  title: {
    playback: 'S1 plays the authored narration to completion',
    geometry: 'S2 has two title lines inside the stage',
    invalid: 'S3 reports all errors and clears an invalid replacement',
    reduced: 'S4 shows the full end of every cue under reduced motion',
    keyboard: 'S5 advances using keyboard focus',
    accessible: 'S6 exposes its name and live caption',
    theme: 'S7 restyles one painted part',
  },
  beat(svg) {
    const reveal = (id: string) => {
      const opacity = Array.from(textDrawing(svg, id).querySelectorAll('tspan'), (span) =>
        sceneOpacity(span, svg),
      );
      if (opacity.length === 0) return 'missing';
      if (opacity.every((value) => value === 0)) return 'hidden';
      return opacity.every((value) => value === 1) ? 'written' : 'partial';
    };
    return [
      Number(getComputedStyle(svgPart(svg, 'n')).opacity),
      Number(getComputedStyle(svgPart(svg, 'k')).opacity),
      reveal('t1'),
      reveal('t2'),
      Number.parseFloat(getComputedStyle(svgPart(svg, 'r')).strokeDashoffset),
    ];
  },
  beats: [
    [1, 1, 'hidden', 'hidden', 1],
    [1, 1, 'written', 'written', 1],
    [1, 1, 'written', 'written', 0],
  ],
  geometry: {
    variants: [
      { data: { number: long, kicker: long, title: [long, long] } },
      { data: { number: '٠٢', kicker: arabic, title: [arabic, arabic] }, rtl: true },
    ],
    check(svg, step) {
      const number = textDrawing(svg, 'n').getBBox();
      expectInside(number, [63, 24, 259, 280]);
      expectInside(textDrawing(svg, 'k').getBBox(), [267, 100, 581, 141]);
      if (step === 0) return;
      const lines = [...svg.querySelectorAll<SVGTextElement>('[part^="t"] text')];
      expect(lines).toHaveLength(2);
      const first = textDrawing(svg, 't1');
      const second = textDrawing(svg, 't2');
      expectInside(first.getBBox(), [267, 132, 609, 204]);
      expectInside(second.getBBox(), [267, 177, 609, 249]);
      expect(first.getBBox().x).toBeGreaterThan(number.x + number.width);
      expect(second.getBBox().x).toBeGreaterThan(number.x + number.width);
      expect(Number(second.getAttribute('y')) - Number(first.getAttribute('y'))).toBe(44);
    },
  },
  invalidData: { number: '02', kicker: 9, title: ['One'] },
  paths: ['data.kicker', 'data.title', 'say'],
  part: { id: 'n', neighbor: 'k', token: '--ki-scene-accent-text', property: 'fill' },
});
