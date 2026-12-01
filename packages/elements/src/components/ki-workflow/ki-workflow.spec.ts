import { describe, expect, it } from 'vitest';

import { edgeCurve, fitView, pointInWorld, revealView, snap, zoomAt } from './workflow-geometry';
import { readEdges, validEdges, validNodes } from './workflow-graph';

describe('workflow geometry', () => {
  it('converts the measured centre of a port through pan and zoom', () => {
    expect(pointInWorld({ x: 82, y: 30 }, { x: 10, y: -10, scale: 2 })).toEqual({
      x: 36,
      y: 20,
    });
  });

  it('joins the two measured points and locates the curve midpoint', () => {
    expect(edgeCurve({ x: 20, y: 40 }, { x: 100, y: 80 })).toEqual({
      path: 'M20,40 C60,40 60,80 100,80',
      midpoint: { x: 60, y: 60 },
    });
  });

  it('uses the output direction even when a node sits behind its source', () => {
    expect(edgeCurve({ x: 100, y: 40 }, { x: -20, y: 80 }, -1).path).toBe(
      'M100,40 C40,40 40,80 -20,80',
    );
  });

  it('zooms around a fixed point and clamps the zoom', () => {
    expect(zoomAt({ x: -10, y: 20, scale: 1 }, { x: 50, y: 50 }, 8)).toEqual({
      x: -70,
      y: -10,
      scale: 2,
    });
  });

  it('centres bounds with a negative origin in the available viewport', () => {
    expect(fitView({ x: -100, y: -20, width: 400, height: 100 }, 220, 150, 10)).toEqual({
      x: 60,
      y: 60,
      scale: 0.5,
    });
  });

  it('reveals the latest focused step when an earlier pan is still pending', () => {
    const rendered = { x: -220, y: 120, scale: 0.5 };
    const pending = { x: 16, y: 120, scale: 0.5 };
    const canvas = { x: 0, y: 0, width: 240, height: 320 };
    const step = { x: 380, y: 152, width: 112, height: 36 };
    expect(revealView(pending, rendered, canvas, step)).toEqual({
      x: -488,
      y: 120,
      scale: 0.5,
    });
  });

  it('snaps on both sides of the coordinate origin', () => {
    expect(snap({ x: -13, y: 19 })).toEqual({ x: -16, y: 16 });
  });
});

describe('workflow data', () => {
  const start = { id: 'start', title: 'Start', type: 'Trigger', x: 0, y: 0 };
  const end = { id: 'end', title: 'End', type: 'Action', x: 100, y: -10 };

  it('keeps unique nodes with finite positions in reading order', () => {
    expect(validNodes([start, { ...start, x: 5 }, { ...end, x: Infinity }, end])).toEqual([
      start,
      end,
    ]);
  });

  it('ignores malformed JSON and entries with invalid endpoint types', () => {
    expect(readEdges('invalid')).toEqual([]);
    expect(readEdges('[null,{"from":false,"to":"end"},{"from":"start","to":"end"}]')).toEqual([
      { from: 'start', to: 'end' },
    ]);
  });

  it('keeps distinct directed links between existing steps', () => {
    const forward = { from: 'start', to: 'end', label: 'Forward' };
    const backward = { from: 'end', to: 'start' };
    expect(
      validEdges(
        [
          forward,
          { ...forward },
          backward,
          { from: 'end', to: 'missing' },
          { from: 'end', to: 'end' },
        ],
        [start, end],
      ),
    ).toEqual([forward, backward]);
  });
});
