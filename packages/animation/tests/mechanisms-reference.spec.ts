import { expect, it } from 'vitest';

import cycle from '../browser-tests/fixtures/references/cycle/four-stages/captured/step-00.json';
import funnel from '../browser-tests/fixtures/references/funnel/four-stages/captured/step-00.json';
import { compareReference, type PaintRecord } from '../browser-tests/mechanisms-reference.js';

it('rejects a translated held bar', () => {
  const moved = funnel.map((r) => (r.part === 'b0' ? { ...r, transform: [1, 0, 0, 1, 10, 0] } : r));
  expect(() => {
    compareReference('funnel', 0, moved, funnel, funnel);
  }).toThrow('b0 rect');
});

it('rejects a smaller held metric font', () => {
  const smaller = cycle.map((r) =>
    r.part === 'mv' ? { ...r, paint: { ...r.paint, 'font-size': '24px' } } : r,
  );
  expect(() => {
    compareReference('cycle', 0, smaller, cycle, cycle);
  }).toThrow('mv text font-size');
});

it('rejects reversed layers in a held frame', () => {
  const layers: PaintRecord[] = [...funnel];
  expect(() => {
    compareReference('funnel', 0, layers, funnel, funnel);
  }).not.toThrow();
  expect(() => {
    compareReference('funnel', 0, layers.reverse(), funnel, funnel);
  }).toThrow('drawing order');
});
