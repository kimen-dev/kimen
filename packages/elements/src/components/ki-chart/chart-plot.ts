import { prepareBarList, rankedRows } from './chart-bar-list';
import { drawBar } from './chart-bar';
import { prepareData, type PreparedChartData } from './chart-data';
import { drawDonut, type DonutModel } from './chart-donut';
import { channelFormatter } from './chart-format';
import { drawGrid, gridHeight, prepareGrid, type GridData } from './chart-grid';
import type { PlotContext, PlotTarget } from './chart-layout';
import { drawTrend } from './chart-line';
import { drawScatter } from './chart-scatter';
import { svg, type SvgChild } from './chart-svg';
import type {
  ChartChannel,
  ChartDatum,
  ChartField,
  ChartOrientation,
  ChartStatuses,
  ChartType,
  ChartValue,
  MeasureChannel,
} from './chart-types';

export interface PlotOptions {
  type: ChartType;
  orientation?: ChartOrientation | undefined;
  stacked?: boolean | undefined;
  highlight?: string | undefined;
  centerLabel?: string | undefined;
  size?: ChartField | undefined;
  label?: ChartField | undefined;
  color?: ChartField | MeasureChannel | undefined;
  allowedUrlOrigins?: readonly string[] | undefined;
  hrefField?: ChartField | undefined;
  statuses?: ChartStatuses | undefined;
  summary?: ChartField | undefined;
  noDataLabel?: string | undefined;
  missingValueLabel?: string | undefined;
}

export interface PlotData extends PreparedChartData {
  grid?: GridData;
}

export function preparePlotData(
  rows: readonly ChartDatum[],
  options: PlotOptions,
  x: ChartChannel,
  y: ChartChannel,
  slots: Map<ChartValue, number>,
  other: string,
): PlotData | undefined {
  const { type, color, statuses } = options;
  if (type === 'heatmap' || type === 'tracker') {
    if (
      !color ||
      (type === 'heatmap' && !('type' in color)) ||
      (type === 'tracker' && (!statuses || Array.isArray(statuses)))
    )
      return undefined;
    return {
      bands: [],
      series: [],
      grid: prepareGrid(
        rows,
        x,
        y,
        color,
        type === 'tracker' ? statuses : undefined,
        options.summary,
      ),
    };
  }
  if (y.type !== 'quantitative') return undefined;
  return type === 'bar-list'
    ? prepareBarList(rows, x, y, options.hrefField, options.allowedUrlOrigins)
    : prepareData(rows, type, x, y, color, slots, other);
}

export interface ChartPlot {
  width?: number;
  height?: number;
  marks: SvgChild;
  targets: PlotTarget[];
  grid?: SvgChild;
  crosshair?: SvgChild;
}

export function plotHeight(
  type: ChartType,
  orientation: ChartOrientation | undefined,
  bands: number,
  grid?: GridData,
  minTargetSize?: number,
): number {
  if (grid) return gridHeight(grid, type === 'tracker', minTargetSize);
  if (type === 'donut') return 168;
  if (type === 'scatter') return 210;
  return type === 'bar' && orientation === 'horizontal' ? Math.max(200, 39 + bands * 28) : 200;
}

export function plotContext(
  model: PreparedChartData,
  width: number,
  height: number,
  rtl: boolean,
  x: ChartChannel,
  y: ChartChannel,
  locale?: string,
): PlotContext {
  return {
    ...model,
    width,
    height,
    rtl,
    xText: channelFormatter(x, locale),
    yText: channelFormatter(y, locale),
    xTick: channelFormatter(x, locale, true),
    yTick: channelFormatter(y, locale, true),
  };
}

export function drawPlot(
  context: PlotContext,
  options: PlotOptions,
  x: ChartChannel,
  y: ChartChannel,
  active: number,
  donut?: DonutModel,
  grid?: GridData,
  locale?: string,
  minTargetSize?: number,
): ChartPlot | undefined {
  const continuous = x.type === 'quantitative' || x.type === 'temporal';
  const zero = y.type === 'quantitative' && y.zero !== false;
  switch (options.type) {
    case 'heatmap':
    case 'tracker':
      return grid && !grid.tooDense && grid.cells.length
        ? drawGrid(
            context,
            grid,
            active,
            options.type === 'tracker',
            options.noDataLabel ?? '',
            'type' in (options.color ?? {})
              ? channelFormatter(options.color as MeasureChannel, locale)
              : String,
            minTargetSize,
          )
        : undefined;
    case 'bar-list':
      return undefined;
    case 'bar':
      return drawBar(
        context,
        active,
        options.orientation === 'horizontal',
        options.stacked === true,
        options.highlight,
      );
    case 'line':
      return drawTrend(context, active, continuous, zero, false);
    case 'area':
      return drawTrend(context, active, continuous, true, true);
    case 'scatter':
      if (x.type !== 'quantitative') return undefined;
      return drawScatter(
        context,
        active,
        zero,
        x.title ?? x.field,
        y.title ?? y.field,
        options.size?.field,
        options.label?.field,
        x.zero === true,
      );
    case 'donut':
      return donut?.parts.length
        ? drawDonut(
            context,
            donut.parts,
            active,
            donut.total,
            options.centerLabel,
            options.missingValueLabel,
          )
        : undefined;
  }
}

function wrapLabel(label: string, limit: number, segmenter: Intl.Segmenter): string[] {
  const characters = Array.from(segmenter.segment(label.trim()), ({ segment }) => segment);
  const lines: string[] = [];
  let start = 0;
  while (start < characters.length) {
    const end = Math.min(start + limit, characters.length);
    let space = end;
    while (space > start && !/^\s/u.test(characters[space] ?? '')) space--;
    const stop = end < characters.length && space > start ? space : end;
    lines.push(characters.slice(start, stop).join('').trimEnd());
    start = stop;
    while (/^\s/u.test(characters[start] ?? '')) start++;
  }
  return lines;
}

/** Lay out the ranking in a static image, where HTML word wrapping is unavailable. */
export function drawBarList(
  context: PlotContext,
  highlight: string | undefined,
  missing: string,
): ChartPlot {
  const padding = 8;
  const lineHeight = 16;
  const valueColumn = context.width / 4;
  const labelColumn = context.width - valueColumn - padding * 3;
  const segmenter = new Intl.Segmenter();
  let height = 0;
  const marks = rankedRows(context).map(({ category, values, start, size }) => {
    const y = height;
    const value = values[0]?.value;
    const label = context.xText(category);
    const reading = value === undefined ? missing : context.yText(value);
    const lines = wrapLabel(label, Math.max(1, Math.floor(labelColumn / 12)), segmenter);
    const rowHeight = Math.max(32, lines.length * lineHeight + 12);
    height += rowHeight + 4;
    return svg(
      'g',
      {},
      svg('rect', {
        x: (context.width * start) / 100,
        y,
        width: (context.width * size) / 100,
        height: rowHeight,
        rx: 8,
        fill: String(category) === highlight ? 'var(--ki-chart-1)' : 'var(--ki-chart-neutral)',
        opacity: 0.24,
      }),
      lines.map((line, index) => {
        const fit = line.length * 14 >= labelColumn;
        return svg(
          'text',
          {
            x: padding,
            y: y + 20 + index * lineHeight,
            class: 'direct',
            textLength: fit ? labelColumn : undefined,
            lengthAdjust: fit ? 'spacingAndGlyphs' : undefined,
          },
          line,
        );
      }),
      svg(
        'text',
        {
          x: context.width - padding,
          y: y + 20,
          class: 'direct',
          'text-anchor': 'end',
          textLength: reading.length * 8 > valueColumn ? valueColumn : undefined,
          lengthAdjust: reading.length * 8 > valueColumn ? 'spacingAndGlyphs' : undefined,
        },
        reading,
      ),
    );
  });
  return { marks, targets: [], height };
}
