// @spec:264-kimen-animation-foundation
import { describe, expect, it } from 'vitest';

import { evaluateFrame, type Operation } from '../src/engine/frame.js';

describe('authored frame evaluation', () => {
  const bases = {
    marker: { x: 28, opacity: 0, attributes: { width: 124 } },
    camera: { x: 0, opacity: 1, attributes: { width: 640 } },
  };
  const ops: Operation<(typeof bases)['marker']>[] = [
    {
      target: 'marker',
      start: 4,
      duration: 1,
      apply: (marker, p) => {
        marker.x += 154 * p;
      },
    },
    {
      target: 'marker',
      start: 4,
      duration: 0,
      apply: (marker) => {
        marker.opacity = 1;
      },
    },
    {
      target: 'marker',
      start: 4,
      duration: 1,
      apply: (marker, p) => {
        marker.attributes.width += 20 * p;
      },
    },
    {
      target: 'camera',
      start: 4,
      duration: 0,
      late: true,
      apply: (camera, _p, frame) => {
        camera.x = frame['marker']?.x ?? 0;
      },
    },
  ];

  it('S11 evaluates an intermediate position after a backward seek', () => {
    const first = evaluateFrame(bases, ops, 4.5);
    expect(first).toEqual({
      marker: { x: 105, opacity: 1, attributes: { width: 134 } },
      camera: { x: 105, opacity: 1, attributes: { width: 640 } },
    });
    expect(evaluateFrame(bases, ops, 7)['marker']?.x).toBe(182);
    expect(evaluateFrame(bases, ops, 4.5)).toEqual(first);
    expect(bases.marker.attributes.width).toBe(124);
  });

  it('sorts by authored start time and preserves insertion order at equal times', () => {
    const result = evaluateFrame(
      bases,
      [
        {
          target: 'marker',
          start: 2,
          duration: 0,
          apply: (marker) => {
            marker.x *= 2;
          },
        },
        {
          target: 'marker',
          start: 1,
          duration: 0,
          apply: (marker) => {
            marker.x = 2;
          },
        },
        {
          target: 'marker',
          start: 2,
          duration: 0,
          apply: (marker) => {
            marker.x += 3;
          },
        },
      ],
      2,
    );
    expect(result['marker']?.x).toBe(7);
  });

  it('rejects a nonfinite frame time', () => {
    expect(() => evaluateFrame(bases, ops, Number.NaN)).toThrow(RangeError);
  });
});
