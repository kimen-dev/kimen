import { expect, it } from 'vitest';

import {
  type Paint,
  comparePaintOrder,
  comparePaintOpacity,
  compareRankingWidth,
} from '../browser-tests/compare-reference-paint.js';

const record: Paint = {
  part: 'a',
  kind: 'path',
  geometry: {},
  effects: [{ opacity: 0.6 }],
  transform: [1, 0, 0, 1, 0, 0],
  paint: {},
};

it('rejects a painted layer swap even when the same visible parts are present', () => {
  const other = { ...record, part: 'b' };
  expect(() => {
    comparePaintOrder([record, other], [record, other]);
  }).not.toThrow();
  expect(() => {
    comparePaintOrder([other, record], [record, other]);
  }).toThrow();
});

it('rejects lost dimming even when the layer remains visible', () => {
  comparePaintOpacity(record, 0.6);
  expect(() => {
    comparePaintOpacity({ ...record, effects: [] }, 0.6);
  }).toThrow();
});

it('allows a rounded capture scale and rejects geometry beyond its quantization', () => {
  compareRankingWidth(342, 319.2, 1.071, 'bar');
  expect(() => {
    compareRankingWidth(342.3, 319.2, 1.071, 'bar');
  }).toThrow();
});

it('matches a hidden stroke whether the renderer holds it undrawn or transparent', () => {
  const undrawn: Paint = {
    ...record,
    geometry: { pathLength: '1' },
    effects: [],
    paint: { fill: 'none', 'stroke-dashoffset': '1px' },
  };
  comparePaintOpacity(undrawn, 0);
  expect(() => {
    comparePaintOpacity({ ...undrawn, paint: { ...undrawn.paint, 'stroke-dashoffset': '0px' } }, 0);
  }).toThrow();
});

it('includes the stroke alpha when a dashed divider fades in', () => {
  const divider: Paint = {
    ...record,
    paint: { fill: 'none', 'stroke-opacity': '0' },
  };
  comparePaintOpacity(divider, 0);
  comparePaintOpacity({ ...divider, paint: { fill: 'none', 'stroke-opacity': '0.5' } }, 0.3);
});
