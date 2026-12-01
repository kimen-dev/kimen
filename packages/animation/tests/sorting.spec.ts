// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/sorting.js';
import { paintScene } from './stage-fixture.js';

const inputs = [
  ['5', '-2'],
  ['5', '2', '7', '3', '6', '1', '4'],
  ['2', '2.1', '2.01', '0', '-0.25', '+2.0', '2.00001'],
];

it.each(inputs.map((values) => ({ values })))(
  'S20 settles the signed numeric order of $values',
  ({ values }) => {
    const data = { values };
    const { stage, part } = paintScene(definition, data);
    const duration = stage.duration;
    stage.render(1.59);
    expect(part('b0').getAttribute('transform')).toBe('translate(0 0)');
    stage.render(duration);
    const ordered = values
      .map((value, index) => {
        const suffix = String(index);
        const bar = part(`b${suffix}`);
        const offset = Number(/^translate\((\S+)/u.exec(bar.getAttribute('transform') ?? '')?.[1]);
        expect(part(`s${suffix}`).style['opacity']).toBe('1');
        const x = Number(bar.getAttribute('x')) + offset;
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + Number(bar.getAttribute('width'))).toBeLessThanOrEqual(640);
        expect(Number(bar.getAttribute('height'))).toBeLessThanOrEqual(212);
        return { value, x };
      })
      .sort((left, right) => left.x - right.x)
      .map(({ value }) => Number(value));
    expect(ordered).toEqual(values.map(Number).sort((a, b) => a - b));
  },
);

it('requires the matching caption count and timing for every sorting profile', () => {
  for (let count = 2; count <= 7; count += 1) {
    const data = { values: Array.from({ length: count }, () => '0') };
    const { steps, duration } = sceneSchedule(definition.descriptor, data);
    expect(
      validateScene(definition.descriptor, {
        type: 'sorting',
        data,
        say: steps.map(([, say]) => say),
      }).ok,
    ).toBe(true);
    expect(duration).toBeGreaterThanOrEqual(6);
    expect(duration).toBeLessThanOrEqual(11);
    for (const [index, [time]] of steps.entries()) {
      const beat = (steps[index + 1]?.[0] ?? duration) - time;
      expect(beat).toBeGreaterThanOrEqual(1.6 - 1e-10);
      expect(beat).toBeLessThanOrEqual(3);
    }
  }
});

it('orders decimal strings that round to the same JavaScript number', () => {
  const values = ['123456789012345679', '123456789012345678'];
  const { stage, part } = paintScene(definition, { values });
  stage.render(6);
  expect(part('b0').getAttribute('transform')).toBe('translate(64 0)');
  expect(part('b1').getAttribute('transform')).toBe('translate(-64 0)');
});
