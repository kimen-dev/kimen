import { rankedRows } from './chart-bar-list';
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
import { svg, type SvgChild } from './chart-svg';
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
  orientation: ChartOrientation | undefined,
  bands: number,
  model?: ChartModel,
  minTargetSize?: number,
): number {
  if (model?.grid) return gridHeight(model.grid, type === 'tracker', minTargetSize);
  if (type === 'donut') return 168;
  if (type === 'scatter') return 210;
  if (type === 'funnel') return Math.max(50, bands * 54 - 10);
  if (type === 'radar') return 264;
  if (type === 'sankey')
    return Math.max(
      222,
      ...(model?.sankey?.columns ?? []).map((column) => column.length * 24 + 12),
    );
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
    case 'funnel': {
      const percent = new Intl.NumberFormat(context.locale, {
        style: 'percent',
        maximumFractionDigits: 0,
      });
      return drawFunnel(
        context,
        active,
        options.highlight,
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
        )
      );
    case 'radar':
      return model?.radarMax === undefined ? undefined : drawRadar(context, model.radarMax, active);
    case 'sankey':
      return model?.sankey && drawSankey(context, model.sankey, active, options.highlight);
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
