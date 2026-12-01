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
  family?: 'mono' | 'display',
  preserveSpace?: boolean,
) => TextMetrics;

/** CSS value used for measurement and paint of the same text role. */
export function textFamily(family: 'mono' | 'display'): string {
  return `var(--ki-scene-font-${family}, var(--ki-typography-family-${family}))`;
}

const closingPunctuation = /^[\p{Pe}\p{Pf}!?,.:;…،؛؟、。！，．：；？]/u;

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
        // A word boundary can also be the gap immediately before its punctuation.
        if (!last && closingPunctuation.test(remaining.slice(candidate).trimStart())) continue;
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
