// @spec:272-scenes-code-ai
import { expect, it } from 'vitest';

import { example } from '../src/components/ki-scene-trace/gallery.js';
import { definition } from '../src/scenes/trace.js';
import { paintScene } from './stage-fixture.js';

it.each([2, 5, 6])('S8 fits line, variable and output rows at %i lines', (count) => {
  const code =
    count === 5
      ? example.data.code
      : Array.from({ length: count }, (_, i) => `instruction(${String(i)})`);
  const vars = count === 5 ? example.data.vars : code.map((_, i) => `v${String(i)}`);
  const snapshots =
    count === 5
      ? example.data.snapshots
      : Array.from({ length: 4 }, (_, step) => ({
          line: Math.min(step, count - 1),
          values: vars.map((_, i) => String(step + i)),
        }));
  const { stage, part } = paintScene(definition, { ...example.data, code, vars, snapshots });
  stage.render(1.799);
  expect(part('v0s0').style['opacity']).toBe('1');
  expect(part('out').style['opacity']).toBe('0');
  stage.render(7.999);
  expect(part('v0s0').style['opacity']).toBe('0');
  expect(part('v0s3').textContent).toBe(count === 5 ? '35' : '3');
  expect(part('v0s3').style['opacity']).toBe('1');
  stage.render(9.8);
  expect(part('cur').getAttribute('transform')).toBe(
    `translate(0 ${String(Math.min(36 * (count - 1), 150))})`,
  );
  expect(part('out').style['opacity']).toBe('1');
  const output = part('outb').children[0];
  expect(Number(output?.getAttribute('y')) + Number(output?.getAttribute('height'))).toBeLessThan(
    360,
  );
});

it('shows supplied variable names when snapshots are omitted', () => {
  const { code, varsTitle, vars, outTitle, output } = example.data;
  const { stage, part } = paintScene(definition, { code, varsTitle, vars, outTitle, output });
  stage.render(1.799);
  expect(part('vt').textContent).toBe(vars[0]);
  expect(part('vp').style['opacity']).toBe('1');
});

it('S7 shows only complete authored snapshots even when the cursor jumps or revisits a line', () => {
  const snapshots = [
    { line: 0, values: ['0', 'ready'] },
    { line: 4, values: ['5', 'printed'] },
    { line: 4, values: ['15', 'again'] },
    { line: 1, values: ['35', 'loop'] },
  ];
  const { stage, part } = paintScene(definition, { ...example.data, snapshots });
  const held = [0.8, 2.2, 4.9, 6.9];
  held.forEach((time, step) => {
    stage.render(time);
    expect(part('cur').getAttribute('transform')).toBe(
      `translate(0 ${String((snapshots[step]?.line ?? 0) * 36)})`,
    );
    for (const [index, snapshot] of snapshots.entries()) {
      snapshot.values.forEach((value, variable) => {
        const cell = part(`v${String(variable)}s${String(index)}`);
        expect(cell.textContent).toBe(value);
        expect(cell.style['opacity']).toBe(index === step ? '1' : '0');
      });
    }
  });
});
