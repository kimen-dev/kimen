// @spec:264-kimen-animation-foundation
import { describe, expect, it } from 'vitest';

import { evaluateFrame, type Operation } from '../src/engine/frame.js';
import { causalChain } from './fixtures/descriptors.js';
import { paintScene } from './fixtures/stage.js';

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

it('holds authored paint roles, a dashed line and edge-anchored growth', () => {
  const { stage, part } = paintScene(
    {
      descriptor: causalChain,
      build(writer) {
        writer.rect({
          id: 'bar',
          x: 10,
          y: 20,
          width: 40,
          height: 20,
          ink: 'series-2',
          radius: 4,
          origin: 'bottom',
          hidden: true,
        });
        writer.line({ id: 'dash', d: 'M10 40H50', dashed: true, ink: 'mark', hidden: true });
        writer.grow(0, 'bar', { axis: 'y', duration: 1 });
        writer.draw(0, 'dash', { duration: 1 });
      },
    },
    { causes: ['One', 'Two'] },
  );
  stage.render(0.5);
  expect(part('bar').getAttribute('transform')).toBe(
    'translate(0 0) translate(30 40) scale(1 0.5) translate(-30 -40)',
  );
  expect(part('bar').style.fill).toBe('var(--_scene-series-2)');
  expect(part('bar').style.rx).toContain('--ki-scene-radius-mark');
  expect(part('dash').style.stroke).toBe('var(--_scene-mark)');
  stage.render(1);
  expect(part('dash').style.strokeDasharray).not.toBe('1 1');
});

it('fits and anchors text and localizes every clock placeholder', () => {
  const { stage, part } = paintScene(
    {
      descriptor: causalChain,
      build(writer) {
        writer.text({
          id: 'label',
          x: 10,
          y: 20,
          text: 'Start',
          width: 100,
          size: 14,
          anchor: 'start',
          family: 'mono',
        });
        writer.num({
          id: 'clock',
          x: 10,
          y: 60,
          value: 12,
          size: 20,
          template: '{n} / {n}',
          width: 45,
          family: 'display',
          watchPartTypography: true,
          repeatNumber: true,
        });
      },
    },
    { causes: ['One', 'Two'] },
  );
  stage.render(1);
  expect(part('label').children[0]?.getAttribute('text-anchor')).toBe('start');
  expect(part('label').children[0]?.style.fontFamily).toContain('--ki-scene-font-mono');
  expect(part('clock').textContent).toBe('12 / 12');
  expect(part('clock').getAttribute('textLength')).toBe('45');
});

it('lets labelled boxes opt in to connector outlines independently of the default', () => {
  const { stage, part } = paintScene(
    {
      descriptor: causalChain,
      build(writer) {
        const panel = { x: 20, y: 30, width: 120, height: 50, label: 'State' };
        writer.box({ ...panel, id: 'plain' });
        writer.box({ ...panel, id: 'connected', x: 200, outline: 'connector' });
      },
    },
    { causes: ['One', 'Two'] },
  );
  stage.render(0);
  expect(part('plain').children[0]?.style.stroke).toBe('var(--_scene-border)');
  expect(part('connected').children[0]?.style.stroke).toBe('var(--_scene-connector)');
});
