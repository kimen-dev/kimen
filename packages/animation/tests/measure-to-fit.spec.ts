import { expect, it } from 'vitest';

import { measureToFit } from '../src/engine/metrics.js';

it('fits a complete line against both bounds without enlarging short text', () => {
  const size = (width: number, height: number) =>
    measureToFit('Word', 40, width, height, (text, fontSize) => ({
      width: text.length * fontSize,
      lineHeight: fontSize * 2,
    }));

  expect(size(200, 80)).toBe(40);
  expect(size(80, 80)).toBe(20);
  expect(size(160, 30)).toBe(15);
});

it('remeasures the fitted size when fixed tracking does not scale with the font', () => {
  const text = 'W'.repeat(60);
  const measure = (value: string, fontSize: number) => ({
    width: value.length * (fontSize + 3),
    lineHeight: fontSize * 2,
  });

  const fitted = measureToFit(text, 20, 480, 40, measure);
  expect(measure(text, fitted).width).toBeLessThanOrEqual(480);
  expect(fitted).toBeCloseTo(5, 2);
});
