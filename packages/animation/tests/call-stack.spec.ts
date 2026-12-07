// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { example } from '../src/components/ki-scene-call-stack/gallery.js';
import { definition } from '../src/scenes/call-stack.js';
import { paintScene } from './stage-fixture.js';

it.each([2, 4, 6])('S14 pushes and unwinds a depth of %i', (count) => {
  const frames =
    count === 4
      ? example.data.frames
      : Array.from({ length: count }, (_, i) => `frame(${String(i)})`);
  const returns = count === 4 ? example.data.returns : frames.slice(1).reverse();
  const { stage, part } = paintScene(definition, { ...example.data, frames, returns });
  const top = String(count - 1);
  stage.render(4.199);
  expect(part(`f${top}`).style['opacity']).toBe('1');
  expect(Number(part(`f${top}`).children[0]?.getAttribute('y'))).toBeGreaterThanOrEqual(58);
  stage.render(5.15);
  expect(part(`k${top}`).style['opacity']).toBe('1');
  expect(part(`k${top}`).textContent).toBe(returns[0]);
  stage.render(5.999);
  expect(part(`f${top}`).style['opacity']).toBe('0');
  stage.render(9);
  expect(part('res').style['opacity']).toBe('1');
  expect(part('f0').style['opacity']).toBe('1');
  expect(part('f1').style['opacity']).toBe('0');
});

it('S15 reports code count, return count and narration count together', () => {
  const result = validateScene(definition.descriptor, {
    ...example,
    data: { ...example.data, code: ['root'], returns: ['1'] },
    say: [],
  });
  expect(result.issues.map(({ code }) => code)).toEqual([
    'list-length',
    'return-count',
    'caption-count',
  ]);
});

it.each([2, 4, 6])('S16 keeps delivered values readable at depth %i', (depth) => {
  const frames = Array.from({ length: depth }, (_, i) => `frame ${String(i)}`);
  const returns = frames
    .slice(1)
    .reverse()
    .map((frame) => `from ${frame}`);
  const { stage, part } = paintScene(definition, { ...example.data, frames, returns });
  for (const [time, delivered] of [
    [4.199, 0],
    [5.999, 1],
    [9, depth - 1],
  ] as const) {
    stage.render(time);
    returns.forEach((value, index) => {
      const row = part(`r${String(index)}`);
      expect(row.textContent).toBe(value);
      expect(row.style['opacity']).toBe(index < delivered ? '1' : '0');
    });
  }
});

it('S13 sends each distinct return to the next frame before popping its caller', () => {
  const { stage, part } = paintScene(definition, example.data);
  const position = (id: string) =>
    Number(/ ([\d.]+)\)$/u.exec(part(id).getAttribute('transform') ?? '')?.[1]);
  const top = example.data.frames.length - 1;
  for (const [index, time] of [4.8, 6.1, 7.3].entries()) {
    const depth = top - index;
    const token = `k${String(depth)}`;
    const frame = `f${String(depth)}`;
    const receiver = `f${String(depth - 1)}`;
    stage.render(time + 0.1);
    const from = position(token);
    expect(part(token).textContent).toBe(example.data.returns[index]);
    stage.render(time + 0.4);
    expect(position(token)).toBeGreaterThan(from);
    expect(part(frame).style['opacity']).toBe('1');
    expect(part(receiver).style['opacity']).toBe('1');
    stage.render(time + 1.15);
    expect(part(frame).style['opacity']).toBe('0');
    expect(part(receiver).style['opacity']).toBe('1');
  }
});

it('S37 shows only author-supplied return copy', () => {
  const { stage, part } = paintScene(definition, { ...example.data, returnsLabel: 'Retornos' });
  stage.render(5.499);
  expect(part('returns-heading').style['opacity']).toBe('0');
  stage.render(5.5);
  expect(part('returns-heading').style['opacity']).toBe('1');
  expect(part('returns-heading').children[0]?.textContent).toBe('Retornos');
});

it('S37 preserves the default Returns heading and honors an explicit blank label', () => {
  const { stage, part } = paintScene(definition, {
    ...example.data,
    result: 'Resultado',
    returnsLabel: '',
  });
  stage.render(8.95);
  expect(part('returns-heading').textContent).toBe('');
  const unlabelled = paintScene(definition, { ...example.data, result: 'Resultado' });
  unlabelled.stage.render(8.95);
  expect(unlabelled.part('returns-heading').textContent).toBe('Returns');
});
