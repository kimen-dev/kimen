import type { SceneTextCapacity } from '../contracts/scene-text-fit.js';

/** Measured width and line height in authored stage units. */
export interface TextMetrics {
  width: number;
  lineHeight: number;
}

export type TextFamily = 'body' | 'display' | 'mono';

/** Resolve the same font role for measurement and rendering. */
export function sceneFont(family: TextFamily): string {
  return `var(--ki-scene-font-${family}, var(--ki-typography-family-${family}))`;
}

/** Evaluates text with the resolved stage font and requested size. */
export type MeasureText = (
  text: string,
  size: number,
  weight: number,
  family?: TextFamily,
  parent?: SVGElement,
  preserveSpace?: boolean,
) => TextMetrics;

/** Reduce a glyph run to fit the usable width and height in authored stage units. */
export function fitFontSize(
  size: number,
  width: number,
  height: number,
  metrics: TextMetrics,
): number {
  return size * Math.min(1, width / (metrics.width || 1), height / (metrics.lineHeight || 1));
}

const capacitySample = 'Hamburgefontsiv 0123456789';

export function textCapacity(
  width: number,
  height: number,
  maxLines: number,
  measure: (text: string) => TextMetrics,
): SceneTextCapacity {
  const sample = measure(capacitySample);
  const lines = Math.max(0, Math.min(maxLines, Math.floor(height / sample.lineHeight)));
  const approximateGraphemes =
    sample.width > 0
      ? lines * Math.max(0, Math.floor((width * capacitySample.length) / sample.width))
      : 0;
  return { width, lines, approximateGraphemes };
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
  onCut?: (text: string) => void,
): readonly string[] {
  const capacity = Math.min(maxLines, Math.floor(height / measure(value).lineHeight));
  if (capacity < 1 || width <= 0) {
    onCut?.(value);
    return [];
  }
  const words = new Intl.Segmenter(locale, { granularity: 'word' });
  const letters = new Intl.Segmenter(locale, { granularity: 'grapheme' });
  const lines: string[] = [];
  let remaining = value;
  for (let i = 0; i < capacity && remaining; i += 1) {
    if (measure(remaining).width <= width) {
      lines.push(remaining);
      remaining = '';
      break;
    }
    const last = i === capacity - 1;
    const suffix = last ? '…' : '';
    const cut = (segments: Intl.Segments) => {
      let end = 0;
      for (const segment of segments) {
        const candidate = segment.index + segment.segment.length;
        if (measure(remaining.slice(0, candidate).trimEnd() + suffix).width > width) break;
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
  if (remaining) onCut?.(remaining);
  return lines;
}

/** Fit the words around a formatted measurement while keeping the measurement intact. */
export function fitNumberLabel(
  before: string,
  number: string,
  after: string,
  width: number,
  locale: string,
  measure: (text: string) => TextMetrics,
  onCut?: (text: string) => void,
): string {
  const full = before + number + after;
  if (measure(full).width <= width) return full;
  const fit = (fragment: string, limit: number, join: (text: string) => string) => {
    const trimmed = fragment.trim();
    const bounded = (text: string) => measure(join(text));
    return fitText(trimmed, limit, bounded(trimmed).lineHeight, 1, locale, bounded, onCut)[0] ?? '';
  };
  const partBefore = fit(
    before,
    Math.max(width - measure(after).width, (width + measure(number).width) / 2),
    (text) => text + before.slice(before.trimEnd().length) + number,
  );
  const left = partBefore ? partBefore + before.slice(before.trimEnd().length) + number : number;
  const joinAfter = (text: string) =>
    left + after.slice(0, after.length - after.trimStart().length) + text;
  const partAfter = fit(after, width, joinAfter);
  const label = partAfter ? joinAfter(partAfter) : left;
  if (measure(label).width <= width) return label;
  onCut?.((before + after).trim());
  return number;
}

/** Reduce a single line to fit both authored bounds while retaining all glyphs. */
export function measureToFit(
  text: string,
  size: number,
  width: number,
  height: number,
  measure: (text: string, fontSize: number) => TextMetrics,
): number {
  const metrics = measure(text, size);
  if (metrics.width <= width && metrics.lineHeight <= height) return size;

  const fits = (size: number) => {
    const metrics = measure(text, size);
    return metrics.width <= width && metrics.lineHeight <= height;
  };
  const estimate = size * Math.min(width / metrics.width, height / metrics.lineHeight);
  if (fits(estimate)) return estimate;

  let low = 0;
  let high = estimate;
  for (let i = 0; i < 12; i += 1) {
    const candidate = (low + high) / 2;
    if (fits(candidate)) low = candidate;
    else high = candidate;
  }
  return low;
}
