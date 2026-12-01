// @spec:273-scenes-video-systems
import { expect, it } from 'vitest';

import input from '../browser-tests/fixtures/references/sampling/card/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/sampling.js';
import { sampleStage } from './fixtures/stage-svg.js';

it('S29 S30 stacks forty deterministic falls into stacks between the bin dividers', () => {
  const { stage, svg } = sampleStage(definition, input.data);
  const balls = svg.part('balls').children;
  const visible = () => balls.filter((ball) => ball.style['opacity'] === '1');
  stage.render(2.199);
  expect(visible()).toHaveLength(1);
  expect(svg.part('bell').style['strokeDashoffset']).toBe('1');
  stage.render(4.199);
  expect(visible()).toHaveLength(17);
  stage.render(7.599);
  expect(visible()).toHaveLength(40);
  expect(svg.part('pegs').children.filter((node) => node.localName === 'circle')).toHaveLength(28);
  stage.render(9.6);
  expect(
    svg
      .part('pegs')
      .children.find((node) => node.localName === 'path')
      ?.getAttribute('d'),
  ).toMatch(/^M184 236V330/u);
  const bins = new Map<number, number[]>();
  for (const ball of balls) {
    const x = Number(ball.getAttribute('cx'));
    const y = Number(ball.getAttribute('cy'));
    expect((x - 201) % 34).toBe(0);
    expect(x).toBeGreaterThanOrEqual(201);
    expect(x).toBeLessThanOrEqual(439);
    expect(y).toBeGreaterThanOrEqual(207);
    expect(y).toBeLessThanOrEqual(326);
    bins.set(x, [...(bins.get(x) ?? []), y]);
  }
  expect(Array.from({ length: 8 }, (_, bin) => bins.get(201 + 34 * bin)?.length ?? 0)).toEqual([
    0, 0, 9, 18, 10, 2, 1, 0,
  ]);
  for (const stack of bins.values()) {
    expect(stack).toEqual(stack.map((_, index) => 326 - index * 7));
  }
  stage.render(9.6);
  expect(svg.part('bell').style['strokeDashoffset']).toBe('0');
  stage.render(2.199);
  expect(visible()).toHaveLength(1);
});

it('S29 S30 stops a fall at the top of a stack that reaches above the bin lip', () => {
  const { svg, stage } = sampleStage(definition, input.data);
  const ball = svg.part('balls').children[36];
  stage.render(7.5);
  let previous = Number(ball?.getAttribute('cy'));
  expect(previous).toBeLessThan(207);
  for (let sample = 1; sample <= 40; sample += 1) {
    stage.render(7.5 + sample / 100);
    const y = Number(ball?.getAttribute('cy'));
    expect(y).toBeGreaterThanOrEqual(previous);
    expect(y).toBeLessThanOrEqual(207);
    previous = y;
  }
  expect(previous).toBe(207);
});

it('S31 diagnoses nonempty data and the wrong caption count', () => {
  const result = validateScene(definition.descriptor, {
    ...input,
    data: { count: 40, seed: 5 },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.count'],
    ['unknown-field', 'data.seed'],
    ['caption-count', 'say'],
  ]);
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
});
