import { drawBar } from './chart-bar';
import type { PreparedChartData } from './chart-data';
import { drawDonut, type DonutModel } from './chart-donut';
import { channelFormatter } from './chart-format';
import type { PlotContext, PlotTarget } from './chart-layout';
import { drawTrend } from './chart-line';
import { drawScatter } from './chart-scatter';
import type { SvgChild } from './chart-svg';
import type { ChartChannel, ChartField, ChartOrientation, ChartType } from './chart-types';

export interface PlotOptions {
  type: ChartType;
  orientation?: ChartOrientation | undefined;
  stacked?: boolean | undefined;
  highlight?: string | undefined;
  centerLabel?: string | undefined;
  size?: ChartField | undefined;
  label?: ChartField | undefined;
  missingValueLabel?: string | undefined;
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
): number {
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
): ChartPlot | undefined {
  const continuous = x.type === 'quantitative' || x.type === 'temporal';
  const zero = y.type === 'quantitative' && y.zero !== false;
  switch (options.type) {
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
