import { svg, type SvgNode } from './chart-svg';
import { numericAxis, type NumericAxis, type PlotContext } from './chart-layout';
import type { Point } from './chart-math';

interface PlotFrame {
  start: number;
  end: number;
  lower: number;
  top: number;
  y: NumericAxis;
  labelSpace: number;
}

export function plotFrame(
  context: PlotContext,
  domain: Point,
  endSpace = 12,
  top = 14,
  bottom = 25,
): PlotFrame {
  const { width, height, rtl, yTick } = context;
  const axis = numericAxis(domain, [0, 1]);
  const labels = axis.values.map((value) => yTick(value, axis.interval));
  const labelSpace = labels.reduce((max, label) => Math.max(max, label.length * 7), 0) + 11;
  const gutter = Math.min(width * 0.33, labelSpace);
  const start = rtl ? width - gutter : gutter;
  const end = rtl ? endSpace : width - endSpace;
  const lower = height - bottom;
  const y = numericAxis(domain, [lower, top]);
  return { start, end, lower, top, y, labelSpace };
}

export function YGrid({
  frame,
  text,
}: {
  frame: ReturnType<typeof plotFrame>;
  text: PlotContext['yTick'];
}): SvgNode {
  const { start, end, lower, y } = frame;
  const rtl = start > end;
  const baseline = (y.values[0] ?? 0) <= 0 && (y.values.at(-1) ?? 0) >= 0 ? y.at(0) : lower;
  return svg(
    'g',
    {},
    y.values.map((value) =>
      svg(
        'g',
        { key: value },
        svg('line', { class: 'grid', x1: start, x2: end, y1: y.at(value), y2: y.at(value) }),
        svg(
          'text',
          {
            class: 'tick',
            x: start + (rtl ? 8 : -8),
            y: y.at(value),
            dy: '.32em',
            'text-anchor': 'end',
          },
          text(value, y.interval),
        ),
      ),
    ),
    svg('line', { class: 'axis', x1: start, x2: end, y1: baseline, y2: baseline }),
  );
}

export function crosshair(x: number, top: number, bottom: number): SvgNode {
  return svg('line', { class: 'crosshair', x1: x, x2: x, y1: top, y2: bottom });
}

export function XTicks({
  ticks,
  y,
  width,
  rtl,
}: {
  ticks: readonly { x: number; text: string }[];
  y: number;
  width: number;
  rtl: boolean;
}): SvgNode {
  const distance =
    ticks.length > 1 ? Math.abs((ticks.at(-1)?.x ?? 0) - (ticks[0]?.x ?? 0)) : Infinity;
  const labelWidth = ticks.reduce((max, tick) => Math.max(max, tick.text.length * 6 + 8), 0);
  const stride =
    distance > 0
      ? Math.max(1, Math.ceil((labelWidth * (ticks.length - 1)) / distance))
      : ticks.length;
  let previous: number | undefined;
  return svg(
    'g',
    {},
    ticks.map(({ x, text }, index) => {
      // A label that might cross an edge of the drawing is set against that
      // edge, which holds it whole whatever its glyphs measure.
      const half = text.length * 3.5;
      const side = x < half ? -1 : x > width - half ? 1 : 0;
      const at = side === 0 ? x : side < 0 ? half : width - half;
      if (index % stride || (previous !== undefined && Math.abs(at - previous) < labelWidth))
        return null;
      previous = at;
      return svg(
        'text',
        {
          key: index,
          class: 'tick',
          // A unit in from the edge: a glyph may reach past its own origin.
          x: side === 0 ? x : side < 0 ? 1 : width - 1,
          y: y,
          // Anchors are logical: the start of a right-to-left label is its right.
          'text-anchor': side === 0 ? 'middle' : side < 0 === rtl ? 'end' : 'start',
        },
        text,
      );
    }),
  );
}
