import { expect, it } from 'vitest';
import { type PaintSnapshot, witness } from '../browser-tests/fixtures/reference-witness.js';
import rooted from '../browser-tests/fixtures/references/tree/card/captured/step-00.json';

const connector = rooted.find((entry) => entry.part === 'ehead');
if (!connector) throw new Error('Missing captured tree connector');

it('distinguishes an early connector from the same connector held undrawn in the capture', () => {
  const drawn = { ...connector, paint: { ...connector.paint, 'stroke-dashoffset': '0px' } };
  expect(witness(rooted, 'ehead', 'path')).toBeUndefined();
  expect(witness([drawn], 'ehead', 'path')).toBeDefined();
});

it('treats a zero-width reveal and a transparent dashed marker as unpainted', () => {
  const ribbon: PaintSnapshot = {
    ...connector,
    paint: { ...connector.paint, fill: 'rgb(1 2 3)', stroke: 'none' },
    effects: [{ opacity: 1, clip: { shapes: [{ kind: 'rect', geometry: { width: '0' } }] } }],
  };
  const limit = {
    ...connector,
    paint: { ...connector.paint, 'stroke-opacity': '0', 'stroke-dashoffset': '0px' },
  };
  expect(witness([ribbon], 'ehead', 'path')).toBeUndefined();
  expect(witness([limit], 'ehead', 'path')).toBeUndefined();
});
