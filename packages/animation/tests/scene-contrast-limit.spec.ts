import { expect, it } from 'vitest';

import { sceneContrastLimit } from '../src/player/scene-contrast.js';

it('lets a status mark dim in more contrast when its ink clears the graphic floor', () => {
  const background = '#f9f7f4';
  const green = '#409b3f';
  const colors = new Map([
    [background, [249, 247, 244, 255]],
    [green, [64, 155, 63, 255]],
  ]);
  const context = {
    fillStyle: 'transparent',
    clearRect: () => undefined,
    fillRect: () => undefined,
    getImageData() {
      return { data: colors.get(this.fillStyle) ?? [0, 0, 0, 0] };
    },
  };
  const doc = {
    createElement: () => ({ getContext: () => context }),
    defaultView: {
      getComputedStyle: (node: object) =>
        node === root ? { backgroundColor: background } : { fill: green, stroke: 'none' },
    },
  };
  const root = { ownerDocument: doc };
  const svg = root as unknown as SVGSVGElement;
  const mark = {
    localName: 'circle',
    querySelector: () => null,
    querySelectorAll: () => [],
  } as unknown as SVGElement;

  const standard = sceneContrastLimit(svg, () => false)(mark, 'mark');
  // The card and foundation use the same 3:1 floor for narrative marks in both modes.
  expect(standard).toBeLessThan(1);
  expect(sceneContrastLimit(svg, () => true)(mark, 'mark')).toBe(standard);
});
