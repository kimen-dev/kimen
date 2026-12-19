import { drawBar } from './chart-bar';
import { drawCombo } from './chart-combo';
import type { PreparedChartData } from './chart-data';
import { drawFunnel } from './chart-funnel';
import { drawHistogram } from './chart-histogram';
import { chartLabels, type ChartModel } from './chart-model';
import { drawRadar } from './chart-radar';
import { drawSankey } from './chart-sankey';
import { drawDonut, type DonutModel } from './chart-donut';
import { channelFormatter } from './chart-format';
import { drawGrid, gridHeight } from './chart-grid';
import type { PlotContext, PlotTarget } from './chart-layout';
import { drawTrend } from './chart-line';
import { drawScatter } from './chart-scatter';
import type { SvgChild } from './chart-svg';
import type {
  ChartChannel,
  ChartField,
  ChartOrientation,
  ChartType,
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
  noDataLabel?: string | undefined;
  missingValueLabel?: string | undefined;
  shareLabel?: string | undefined;
  conversionLabel?: string | undefined;
  dropOffLabel?: string | undefined;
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
  model?: ChartModel,
  minTargetSize?: number,
  compact = false,
): number {
  if (model?.grid) return gridHeight(model.grid, type === 'tracker', minTargetSize);
  if (type === 'donut') return 168;
  if (type === 'scatter') return 210;
  if (type === 'funnel') return Math.max(50, (model?.bands.length ?? 0) * 54 - 10);
  if (type === 'radar') return 264;
  if (type === 'sankey')
    return Math.max(
      222,
      ...(model?.sankey?.columns ?? []).map((column) => column.length * 24 + 12),
    );
  // All compact page charts share this geometry on web and native.
  if (compact && (type === 'bar' || type === 'line' || type === 'area')) return 150;
  return 200;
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
    locale,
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
  model?: ChartModel,
  minTargetSize?: number,
): ChartPlot | undefined {
  const grid = model?.grid;
  const highlight = options.highlight ?? undefined;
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
              ? channelFormatter(options.color as MeasureChannel, context.locale)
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
        highlight,
        [],
        minTargetSize,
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
        options.size,
        options.label?.field,
        x.zero === true,
      );
    case 'funnel': {
      const percent = new Intl.NumberFormat(context.locale, {
        style: 'percent',
        maximumFractionDigits: 0,
      });
      return drawFunnel(
        context,
        active,
        highlight,
        (value) => percent.format(value),
        options.shareLabel ?? chartLabels.shareLabel,
        options.conversionLabel ?? chartLabels.conversionLabel,
        options.dropOffLabel ?? chartLabels.dropOffLabel,
      );
    }
    case 'histogram':
      return (
        model?.histogram &&
        drawHistogram(
          context,
          model.histogram.bins,
          model.histogram.markers,
          active,
          channelFormatter(x, context.locale, 'precise'),
          minTargetSize,
        )
      );
    case 'combo':
      return (
        model?.overlay &&
        drawCombo(
          context,
          model.overlay,
          active,
          options.stacked === true,
          options.missingValueLabel ?? '—',
          minTargetSize,
        )
      );
    case 'radar':
      return model?.radarMax === undefined ? undefined : drawRadar(context, model.radarMax, active);
    case 'sankey':
      return model?.sankey && drawSankey(context, model.sankey, active, highlight);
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
