import type { MeasureText, TextMetrics } from './metrics.js';
import type { BoxOptions, LineOptions, PositionOptions, Stage, TextOptions } from './stage.js';

export type LayoutBox = BoxOptions & { surface?: 'node-muted' };

export type LayoutLine = LineOptions & { dashed?: boolean };

export type LayoutText = TextOptions & {
  align?: 'left' | 'right';
  family?: 'display' | 'mono';
  fit?: 'shrink';
};

export type LayoutRect = PositionOptions & {
  width: number;
  height: number;
  radius?: number;
  rounded?: boolean;
};

export type LayoutMeasure = (
  ...args: [...Parameters<MeasureText>, family?: LayoutText['family']]
) => ReturnType<MeasureText>;

// Authored scenes can opt into layout roles without changing the engine's public types.
export const layout = {
  box<Data>(stage: Stage<Data>, options: LayoutBox): void {
    stage.box(options);
  },
  line<Data>(stage: Stage<Data>, options: LayoutLine): void {
    stage.line(options);
  },
  text<Data>(stage: Stage<Data>, options: LayoutText): void {
    stage.text(options);
  },
  rect<Data>(stage: Stage<Data>, options: LayoutRect): void {
    stage.rect(options);
  },
  callout<Data>(stage: Stage<Data>, options: LayoutText & { d: string }): void {
    stage.callout(options);
  },
};

/** Reduce a single line to fit both authored bounds while retaining all glyphs. */
export function measureToFit(
  text: string,
  size: number,
  width: number,
  height: number,
  measure: (text: string, fontSize: number) => TextMetrics,
): number {
  const metrics = measure(text, size);
  return size * Math.min(1, width / metrics.width, height / metrics.lineHeight);
}
