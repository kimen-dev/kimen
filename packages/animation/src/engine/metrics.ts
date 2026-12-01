/** Measured width and line height in authored stage units. */
export interface TextMetrics {
  width: number;
  lineHeight: number;
}

/** Evaluates text with the resolved stage font and requested size. */
export type MeasureText = (
  text: string,
  size: number,
  weight: number,
  font?: 'display',
) => TextMetrics;

export const displayFont = 'var(--ki-scene-font-display, var(--ki-typography-family-display))';

/** Reduce a glyph run to fit the usable width and height in authored stage units. */
export function fitFontSize(
  size: number,
  width: number,
  height: number,
  metrics: TextMetrics,
): number {
  return size * Math.min(1, width / (metrics.width || 1), height / (metrics.lineHeight || 1));
}

/** Fit text to both bounds. Prefer word boundaries and truncate at graphemes. */
export function fitText(
  value: string,
  width: number,
  height: number,
  maxLines: number,
  locale: string,
  measure: (text: string) => TextMetrics,
): readonly string[] {
  const capacity = Math.min(maxLines, Math.floor(height / measure(value).lineHeight));
  if (capacity < 1 || width <= 0) return [];
  const words = new Intl.Segmenter(locale, { granularity: 'word' });
  const letters = new Intl.Segmenter(locale, { granularity: 'grapheme' });
  const lines: string[] = [];
  let remaining = value;
  for (let i = 0; i < capacity && remaining; i += 1) {
    if (measure(remaining).width <= width) {
      lines.push(remaining);
      break;
    }
    const last = i === capacity - 1;
    const suffix = last ? '…' : '';
    const cut = (segments: Intl.Segments) => {
      let end = 0;
      for (const segment of segments) {
        const candidate = segment.index + segment.segment.length;
        if (measure(remaining.slice(0, candidate).trimEnd() + suffix).width > width) break;
        end = candidate;
      }
      return end;
    };
    const end = (last ? 0 : cut(words.segment(remaining))) || cut(letters.segment(remaining));
    if (end === 0 && (!last || measure(suffix).width > width)) break;
    lines.push(remaining.slice(0, end).trimEnd() + suffix);
    remaining = remaining.slice(end).trimStart();
  }
  return lines;
}
