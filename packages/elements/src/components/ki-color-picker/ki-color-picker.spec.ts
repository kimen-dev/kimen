import { describe, expect, it } from 'vitest';
import { formatColor, parseColor } from './ki-color-picker.math';

function color(input: string) {
  const parsed = parseColor(input);
  if (!parsed) throw new Error(`Invalid test colour: ${input}`);
  return parsed;
}

describe('opaque colour conversion', () => {
  it.each([
    ['#f00', '#ff0000'],
    ['BC4C26', '#bc4c26'],
    ['#1a9a8a', '#1a9a8a'],
    ['rgb(0 100% 0)', '#00ff00'],
    ['hsl(240 100% 50%)', '#0000ff'],
    ['oklch(100% 0 0)', '#ffffff'],
    ['oklch(0.62796 0.25768 29.23389)', '#ff0000'],
  ])('normalizes %s to %s', (input, hex) => {
    expect(formatColor(color(input))).toBe(hex);
  });

  it.each([
    '',
    '#1234',
    '#abcxyz',
    'rgb(1 2 3 / .5)',
    'oklch(1 0)',
    'oklch(1e800 1 4)',
    'hsl(5 2 3)',
  ])('rejects malformed or translucent colour %s', (input) => {
    expect(parseColor(input)).toBeUndefined();
  });

  it.each(['hex', 'rgb', 'hsl', 'oklch'] as const)('round trips a palette through %s', (format) => {
    for (const hex of ['#bc4c26', '#1a9a8a', '#000000', '#ffffff', '#aa00d1']) {
      const representation = formatColor(color(hex), format);
      expect(formatColor(color(representation))).toBe(hex);
    }
  });

  it('uses the entire hue spectrum and preserves OKLCH lightness and hue in gamut', () => {
    expect(formatColor({ hue: 360, saturation: 1, brightness: 1 })).toBe('#ff0000');
    const mapped = formatColor(color('oklch(0.5 0.4 240)'), 'oklch');
    expect(mapped).toMatch(/^oklch\(0\.5 0\.[^ ]+ 240\)$/);
    expect(formatColor(color(mapped))).not.toBe('#0045ff');
  });
});
