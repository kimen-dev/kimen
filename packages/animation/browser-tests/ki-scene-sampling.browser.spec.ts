// @spec:273-scenes-video-systems
import { expect } from 'vitest';
import { defineCustomElement } from '../dist/components/ki-scene-sampling.js';
import input from './fixtures/references/sampling/card/spec.json';
import { expectInside, runVideoSceneContract, svgPart } from './video-systems-fixture.js';

runVideoSceneContract({
  input,
  name: 'Chance and sampling',
  define: defineCustomElement,
  starts: [0, 2.2, 4.2, 7.6],
  ends: [2.199, 4.199, 7.599, 9.6],
  title: {
    playback: 'S29 plays the authored narration to completion',
    geometry: 'S30 fits forty settled balls inside the stage',
    invalid: 'S31 reports all errors and clears an invalid replacement',
    reduced: 'S32 shows the full end of every cue under reduced motion',
    keyboard: 'S33 advances using keyboard focus',
    accessible: 'S34 exposes its name and live caption',
    theme: 'S35 restyles one painted part',
  },
  beat(svg) {
    const balls = [...svgPart(svg, 'balls').querySelectorAll('circle')];
    const visible = balls.filter((ball) => getComputedStyle(ball).opacity === '1');
    return [
      visible.length,
      Number(visible[0]?.getAttribute('cx')),
      Number(visible[0]?.getAttribute('cy')),
      Number.parseFloat(getComputedStyle(svgPart(svg, 'bell')).strokeDashoffset),
    ];
  },
  beats: [
    [1, 303, 326, 1],
    [17, 303, 326, 1],
    [40, 303, 326, 1],
    [40, 303, 326, 0],
  ],
  geometry: {
    check(svg, step) {
      const board = svgPart(svg, 'pegs');
      const [dividers, floor] = board.querySelectorAll('path');
      const pegs = [...board.querySelectorAll('circle')];
      expect(pegs).toHaveLength(28);
      for (let row = 0; row < 7; row += 1) {
        expect(pegs.filter((peg) => Number(peg.getAttribute('cy')) === 60 + row * 24)).toHaveLength(
          row + 1,
        );
      }
      const columns = Array.from({ length: 9 }, (_, index) => 184 + 34 * index);
      expect(dividers?.getAttribute('d')).toBe(
        columns.map((x) => `M${String(x)} 236V330`).join(''),
      );
      expect(floor?.getAttribute('d')).toBe('M184 330H456');
      const balls = [...svgPart(svg, 'balls').querySelectorAll('circle')];
      expect(balls).toHaveLength(40);
      for (const ball of balls) {
        if (getComputedStyle(ball).opacity === '1')
          expectInside(ball.getBBox(), [184, 28, 456, 330]);
      }
      if (step < 3) return;
      const stacks = columns.slice(0, -1).map((left) =>
        balls
          .filter((ball) => Math.abs(Number(ball.getAttribute('cx')) - (left + 17)) < 0.1)
          .map((ball) => Number(ball.getAttribute('cy')))
          .sort((a, b) => b - a),
      );
      expect(stacks.map((stack) => stack.length)).toEqual([0, 0, 9, 18, 10, 2, 1, 0]);
      for (const stack of stacks) expect(stack).toEqual(stack.map((_, index) => 326 - 7 * index));
    },
  },
  invalidData: { count: 40, seed: 5 },
  paths: ['data.count', 'data.seed', 'say'],
  part: {
    id: 'bell',
    neighbor: 'pegs',
    neighborDrawing: 'path',
    token: '--ki-scene-accent',
    property: 'stroke',
    time: 9.6,
  },
});
