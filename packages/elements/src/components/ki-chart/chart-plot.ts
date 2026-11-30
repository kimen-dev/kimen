import { drawBarList, prepareBarList } from './chart-bar-list';
import { drawBar } from './chart-bar';
import { prepareData, type PreparedChartData } from './chart-data';
import { drawDonut, type DonutModel } from './chart-donut';
import { channelFormatter } from './chart-format';
import { drawGrid, gridHeight, prepareGrid, type GridData } from './chart-grid';
import type { PlotContext, PlotTarget } from './chart-layout';
import { drawTrend } from './chart-line';
import { drawScatter } from './chart-scatter';
import type { SvgChild } from './chart-svg';
import type {
  ChartChannel,
  ChartDatum,
  ChartField,
  ChartOrientation,
  ChartStatus,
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
  statuses?: readonly ChartStatus[] | undefined;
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
  const { type, color } = options;
  if (type === 'heatmap' || type === 'tracker') {
    if (
      !color ||
      (type === 'heatmap' && !('type' in color)) ||
      (type === 'tracker' && !Array.isArray(options.statuses))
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
        type === 'tracker' ? options.statuses : undefined,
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
): number {
  if (grid) return gridHeight(grid, type === 'tracker');
  if (type === 'bar-list') return bands * 36;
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
          )
        : undefined;
    case 'bar-list':
      return drawBarList(context, options.highlight, options.missingValueLabel ?? '');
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
