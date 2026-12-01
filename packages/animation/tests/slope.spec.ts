// @spec:267-scenes-compare
import { expect, it } from 'vitest';

import sample from '../browser-tests/fixtures/references/slope/six-rows/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/slope.js';
import { testStage } from './fixtures/stage.js';

it('S20 preserves the authored six rows and connects positions on the same scale', () => {
  const { stage, svg } = testStage(definition, sample.data);
  stage.render(2.199);
  expect(svg.querySelector<SVGElement>('[part="tl0"]')?.style.opacity).toBe('1');
  expect(svg.querySelector<SVGElement>('[part="tr0"]')?.style.opacity).toBe('0');
  stage.render(8.4);
  expect(svg.querySelector('[part="l0"]')?.getAttribute('d')).toBe('M220 104L420 264');
  expect(svg.querySelector('[part="l4"]')?.getAttribute('d')).toBe('M220 232L420 168');
  expect(svg.querySelector<SVGElement>('[part="l4"]')?.style.stroke).toBe('var(--_scene-accent)');
});

it('S20 fits negative, tied and large endpoints in a two-row comparison', () => {
  const data = {
    ...sample.data,
    rows: [
      { left: 'A  -120', right: '400  A' },
      { left: 'B  -120', right: '-120  B' },
    ],
  };
  const { stage, svg } = testStage(definition, data);
  stage.render(8.4);
  const positions = ['p0', 'p1', 'q0', 'q1'].map((id) =>
    Number(svg.querySelector(`[part="${id}"]`)?.getAttribute('cy')),
  );
  expect(positions[0]).toBe(positions[1]);
  expect(positions[0]).toBe(positions[3]);
  expect(Math.min(...positions)).toBeGreaterThanOrEqual(80);
  expect(Math.max(...positions)).toBeLessThanOrEqual(320);
  expect(svg.querySelector('[part="tl0"] text')?.getAttribute('y')).not.toBe(
    svg.querySelector('[part="tl1"] text')?.getAttribute('y'),
  );
});

it('S21 rejects both malformed endpoint captions and the invalid list and cue counts', () => {
  const data = { ...sample.data, rows: [...sample.data.rows, { left: 'slow', right: 'fast' }] };
  const { issues } = validateScene(definition.descriptor, { ...sample, data, say: [] });
  expect(issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.rows'],
    ['endpoint-format', 'data.rows[6].left'],
    ['endpoint-format', 'data.rows[6].right'],
    ['caption-count', 'say'],
  ]);
});

it('uses the available scale for small differences between large values', () => {
  const data = {
    ...sample.data,
    rows: [
      { left: 'A  1002', right: '1001  A' },
      { left: 'B  1001', right: '1002  B' },
    ],
  };
  const { stage, svg } = testStage(definition, data);
  stage.render(8.4);
  const a = Number(svg.querySelector('[part="p0"]')?.getAttribute('cy'));
  const b = Number(svg.querySelector('[part="p1"]')?.getAttribute('cy'));
  expect(b - a).toBeGreaterThan(100);
});
