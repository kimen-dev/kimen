import { h } from '@stencil/core';
import { numericAxis, type PlotContext } from './chart-layout';
import type { Point } from './chart-math';

export function plotFrame(
  context: PlotContext,
  domain: Point,
  endSpace = 12,
  top = 14,
  bottom = 25,
) {
  const { width, height, rtl, yTick } = context;
  const labels = numericAxis(domain, [0, 1]).values.map(yTick);
  const gutter = Math.min(width * 0.33, Math.max(...labels.map((label) => label.length * 7)) + 11);
  const start = rtl ? width - gutter : gutter;
  const end = rtl ? endSpace : width - endSpace;
  const lower = height - bottom;
  const y = numericAxis(domain, [lower, top]);
  return { start, end, lower, top, y };
}

export function YGrid({
  frame,
  text,
}: {
  frame: ReturnType<typeof plotFrame>;
  text: PlotContext['yTick'];
}) {
  const { start, end, lower, y } = frame;
  const rtl = start > end;
  const baseline = (y.values[0] ?? 0) <= 0 && (y.values.at(-1) ?? 0) >= 0 ? y.at(0) : lower;
  return (
    <g>
      {y.values.map((value) => (
        <g key={value}>
          <line class="grid" x1={start} x2={end} y1={y.at(value)} y2={y.at(value)} />
          <text
            class="tick"
            x={start + (rtl ? 8 : -8)}
            y={y.at(value)}
            dy=".32em"
            text-anchor="end"
          >
            {text(value)}
          </text>
        </g>
      ))}
      <line class="axis" x1={start} x2={end} y1={baseline} y2={baseline} />
    </g>
  );
}

export function XTicks({ ticks, y }: { ticks: readonly { x: number; text: string }[]; y: number }) {
  const distance =
    ticks.length > 1 ? Math.abs((ticks.at(-1)?.x ?? 0) - (ticks[0]?.x ?? 0)) : Infinity;
  const labelWidth = Math.max(0, ...ticks.map((tick) => tick.text.length * 6 + 8));
  const stride =
    distance > 0
      ? Math.max(1, Math.ceil((labelWidth * (ticks.length - 1)) / distance))
      : ticks.length;
  let previous: number | undefined;
  return (
    <g>
      {ticks.map(({ x, text }, index) => {
        if (index % stride || (previous !== undefined && Math.abs(x - previous) < labelWidth))
          return null;
        previous = x;
        return (
          <text key={index} class="tick" x={x} y={y} text-anchor="middle">
            {text}
          </text>
        );
      })}
    </g>
  );
}
