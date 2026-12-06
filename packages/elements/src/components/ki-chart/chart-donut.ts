import type { ChartPlot } from './chart-plot';
import { svg } from './chart-svg';
import { aggregate, chartColor, type Band, type Datum } from './chart-data';
import type { PlotContext, PlotTarget } from './chart-layout';
import { magnitudeOf, type Point } from './chart-math';
import type { ChartChannel, ChartValue } from './chart-types';

const TURN = Math.PI * 2;

function polar([x, y]: Point, radius: number, angle: number): Point {
  return [x + radius * Math.sin(angle), y - radius * Math.cos(angle)];
}

export function donutArc(
  center: Point,
  inner: number,
  outer: number,
  start: number,
  end: number,
): string {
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

interface DonutPart {
  category: ChartValue;
  label?: string;
  value: number | undefined;
  share: number;
  slot: number;
  datum: Datum | undefined;
}

export interface DonutModel {
  parts: DonutPart[];
  table: DonutPart[];
  total: number | undefined;
}

export function donutParts(
  bands: Band[],
  other: string,
  x: ChartChannel,
  y: ChartChannel,
): DonutModel {
  const values = bands.flatMap((band) => band.values.map((datum) => datum.value));
  const magnitude = magnitudeOf(values);
  const denominator = magnitude ? values.reduce((sum, value) => sum + value / magnitude, 0) : 1;
  const table: DonutPart[] = bands.map(({ category, values: [datum] }) => ({
    category,
    value: datum?.value,
    share: datum ? datum.value / magnitude / denominator : 0,
    slot: datum?.series.slot ?? 0,
    datum,
  }));
  const parts = table.filter(({ datum }) => datum !== undefined);
  if (parts.length > 5) {
    const rest = parts.splice(4);
    const value = aggregate(
      rest.flatMap((part) => part.value ?? []),
      'sum',
    );
    const series = { key: null, label: other, slot: 0 };
    parts.push({
      category: null,
      label: other,
      value,
      share: rest.reduce((sum, part) => sum + part.share, 0),
      slot: 0,
      datum:
        value === undefined
          ? undefined
          : {
              row: { [x.field]: other, [y.field]: value },
              value,
              category: other,
              series,
            },
    });
  }
  return { parts, table, total: aggregate(values, 'sum') };
}

export function drawDonut(
  context: PlotContext,
  parts: DonutPart[],
  active: number,
  total: number | undefined,
  caption?: string,
  missing = '—',
): ChartPlot {
  const { width, height, xText, yText } = context;
  const outer = Math.max(0, Math.min(height / 2 - 4, width / 2 - 4, 84));
  const inner = outer * 0.64;
  const center: Point = [width / 2, height / 2];
  const targets: PlotTarget[] = [];
  let start = 0;
  const marks = parts.map((part, index) => {
    const end = index === parts.length - 1 ? TURN : start + part.share * TURN;
    const point = polar(center, (outer + inner) / 2, (start + end) / 2);
    targets.push({
      point,
      title: part.label ?? xText(part.category),
      values: part.datum ? [part.datum] : [],
      arc: { center, inner, outer, start, end },
      summary: { value: part.value, share: part.share },
    });
    const path = donutArc(center, inner, outer, start, end);
    start = end;
    return svg(
      'g',
      { key: index, class: active >= 0 && active !== index ? 'dim' : '' },
      svg('path', { class: 'slice', fill: chartColor(part.slot), d: path }),
      parts.length > 1 &&
        svg('path', { class: 'hatch', fill: `url(#hatch-${String(part.slot)})`, d: path }),
    );
  });
  return {
    marks: svg(
      'g',
      {},
      marks,
      svg(
        'text',
        {
          class: 'total',
          x: center[0],
          y: center[1] - (caption ? 4 : 0),
          dy: caption ? undefined : '.32em',
          'text-anchor': 'middle',
        },
        total === undefined ? missing : yText(total),
      ),
      caption &&
        svg(
          'text',
          { class: 'tick', x: center[0], y: center[1] + 15, 'text-anchor': 'middle' },
          caption,
        ),
    ),
    targets,
  };
}
