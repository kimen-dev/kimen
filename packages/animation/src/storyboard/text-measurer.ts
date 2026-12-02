import type { MeasureText } from '../engine/metrics.js';
import { fontAdvances } from './font-advances.js';

type Widths = readonly [number, number?, number?, number?];
type Font = keyof typeof fontAdvances;
const weights = [400, 450, 600, 700];
const indexed = new Map<Font, Map<string, Widths>>();
export type StoryboardMeasure = (...args: Parameters<MeasureText>) => ReturnType<MeasureText> & {
  ascent: number;
  descent: number;
};

export function storyboardMeasurer(
  family: string,
  diagnostic?: (message: string) => void,
): StoryboardMeasure {
  const name = family.split(',')[0]?.replace(/["']/gu, '').trim() ?? '';
  const supported = Object.hasOwn(fontAdvances, name);
  const font: Font = supported
    ? (name as Font)
    : family.includes('monospace')
      ? 'JetBrains Mono'
      : 'Instrument Sans';
  const face = fontAdvances[font];
  let glyphs = indexed.get(font);
  if (!glyphs) {
    glyphs = new Map();
    for (const [letters, ...widths] of face.groups)
      for (const character of letters) glyphs.set(character, widths);
    indexed.set(font, glyphs);
  }
  const metrics = glyphs;
  return (value, size, weight) => {
    if (value && !supported) diagnostic?.(`Estimated font metrics for "${name}" using "${font}".`);
    const upper = weights.findIndex((sample) => sample >= weight);
    const right = upper === -1 ? weights.length - 1 : upper;
    const left = Math.max(0, right - 1);
    const lowWeight = weights[left] ?? 400;
    const highWeight = weights[right] ?? lowWeight;
    const mix =
      right === left ? 0 : (Math.min(highWeight, weight) - lowWeight) / (highWeight - lowWeight);
    let units = 0;
    for (const character of value.normalize('NFC')) {
      const advances = metrics.get(character);
      if (advances) {
        const low = advances[left] ?? advances[0];
        units += low + ((advances[right] ?? advances[0]) - low) * mix;
      } else if (!/[\p{Mark}\p{Cf}]/u.test(character)) {
        diagnostic?.(`Estimated missing glyph metrics for "${name || font}".`);
        units += /\p{Script=Han}|\p{Script=Hangul}|\p{Extended_Pictographic}/u.test(character)
          ? face.units
          : face.units * 0.55;
      }
    }
    const scale = size / face.units;
    return {
      width: units * scale,
      lineHeight: size * 1.1,
      ascent: face.ascent * scale,
      descent: face.descent * scale,
    };
  };
}
