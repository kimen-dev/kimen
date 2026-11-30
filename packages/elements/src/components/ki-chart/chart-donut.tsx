import { h } from '@stencil/core';
import { chartColor, type Band } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import type { ChartChannel } from './chart-types';
import type { Point } from './chart-math';

const TURN = Math.PI * 2;

function polar([x, y]: Point, radius: number, angle: number): Point {
  return [x + radius * Math.sin(angle), y - radius * Math.cos(angle)];
}

export function donutArc(center: Point, inner: number, outer: number, start: number, end: number) {
  const arc = (radius: number, from: number, to: number) => {
    const sweep = from < to ? 1 : 0;
    const point = polar(center, radius, to);
    return `A${String(radius)},${String(radius)} 0 ${String(Math.abs(to - from) > Math.PI ? 1 : 0)} ${String(sweep)} ${point.join(',')}`;
  };
  if (end - start >= TURN - 1e-8) {
    const half = start + Math.PI;
    return `M${polar(center, outer, start).join(',')}${arc(outer, start, half)}${arc(outer, half, end)}Z M${polar(center, inner, end).join(',')}${arc(inner, end, half)}${arc(inner, half, start)}Z`;
  }
  return `M${polar(center, outer, start).join(',')}${arc(outer, start, end)}L${polar(center, inner, end).join(',')}${arc(inner, end, start)}Z`;
}

export function donutParts(bands: Band[], other: string, x: ChartChannel, y: ChartChannel) {
  const parts = bands.map(({ category, values }, index) => {
    const value = values.reduce((total, datum) => total + datum.value, 0);
    const row =
      values.length === 1 && values[0] ? values[0].row : { [x.field]: category, [y.field]: value };
    return {
      row,
      value,
      category,
      series: { key: category, label: String(category), slot: values[0]?.series.slot ?? index + 1 },
    };
  });
  if (parts.length <= 5 && !parts.some((part) => part.category === other)) return parts;
  const named = parts.filter((part) => part.category !== other);
  const rest = named.length < 5 ? [] : named.splice(4);
  const value = [...rest, ...parts.filter((part) => part.category === other)].reduce(
    (total, part) => total + part.value,
    0,
  );
  return [
    ...named,
    {
      row: { [x.field]: other, [y.field]: value },
      value,
      category: other,
      series: { key: other, label: other, slot: 0 },
    },
  ];
}

export function drawDonut(
  context: PlotContext,
  parts: ReturnType<typeof donutParts>,
  active: number,
  total: number,
  caption?: string,
) {
  const { width, height, xText, yText } = context;
  const outer = Math.max(0, Math.min(height / 2 - 4, width / 2 - 4, 84));
  const inner = outer * 0.64;
  const center: Point = [width / 2, height / 2];
  const targets: PlotTarget[] = [];
  let start = 0;
  const marks = parts.map((part, index) => {
    const end = start + (part.value / total) * TURN;
    const point = polar(center, (outer + inner) / 2, (start + end) / 2);
    targets.push({
      point,
      title: xText(part.category),
      values: [part],
      arc: { center, inner, outer, start, end },
    });
    const path = donutArc(center, inner, outer, start, end);
    start = end;
    return (
      <path
        key={index}
        class={`slice ${active >= 0 && active !== index ? 'dim' : ''}`}
        fill={chartColor(part.series.slot)}
        d={path}
      />
    );
  });
  return {
    marks: (
      <g>
        {marks}
        <text
          class="total"
          x={center[0]}
          y={center[1] - (caption ? 4 : 0)}
          dy=".32em"
          text-anchor="middle"
        >
          {yText(total)}
        </text>
        {caption && (
          <text class="tick" x={center[0]} y={center[1] + 15} text-anchor="middle">
            {caption}
          </text>
        )}
      </g>
    ),
    targets,
  };
}
