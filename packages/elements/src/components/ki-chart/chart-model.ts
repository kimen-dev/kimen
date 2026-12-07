import { prepareBarList } from './chart-bar-list';
import { chartLimits, radarAxesMatch } from './chart-contract';
import {
  prepareData,
  readDatum,
  type Datum,
  type PreparedChartData,
  type Series,
} from './chart-data';
import { prepareGrid, type GridData } from './chart-grid';
import { histogramBins } from './chart-histogram';
import { sankeyGraph, type SankeyGraph } from './chart-sankey-layout';
import type {
  ChartChannel,
  ChartDatum,
  ChartDomain,
  ChartField,
  ChartLine,
  ChartMarker,
  ChartSankeyLink,
  ChartSankeyNode,
  ChartStatuses,
  ChartType,
  ChartValue,
  MeasureChannel,
} from './chart-types';

export const chartLabels = {
  shareLabel: 'Share',
  conversionLabel: 'Continue',
  dropOffLabel: 'Drop-off',
  rangeLabel: 'Range',
  countLabel: 'Count',
  referenceLabel: 'Reference value',
  sourceLabel: 'Source',
  targetLabel: 'Target',
  valueLabel: 'Value',
} as const;

export interface ChartInputs {
  type: ChartType;
  x?: ChartChannel | undefined;
  y?: ChartChannel | undefined;
  color?: ChartField | MeasureChannel | undefined;
  allowedUrlOrigins?: readonly string[] | undefined;
  hrefField?: ChartField | undefined;
  statuses?: ChartStatuses | undefined;
  summary?: ChartField | undefined;
  line?: ChartLine | undefined;
  domain?: ChartDomain | undefined;
  bins?: number | undefined;
  binWidth?: number | undefined;
  markers?: readonly ChartMarker[] | undefined;
  axes?: readonly string[] | undefined;
  max?: number | undefined;
  nodes?: readonly ChartSankeyNode[] | undefined;
  links?: readonly ChartSankeyLink[] | undefined;
}

export interface ChartModel extends PreparedChartData {
  x: ChartChannel;
  y: ChartChannel;
  histogram?: { bins: ReturnType<typeof histogramBins>; markers: readonly ChartMarker[] };
  sankey?: SankeyGraph;
  overlay?: ReadonlyMap<ChartValue, Datum>;
  radarMax?: number;
  grid?: GridData;
}

const category: ChartChannel = { field: 'category', type: 'nominal' };
const number: ChartChannel = {
  field: 'value',
  type: 'quantitative',
  format: { notation: 'standard', maximumFractionDigits: 0 },
};

function isCategory(channel: ChartChannel) {
  return channel.type === 'nominal' || channel.type === 'ordinal';
}

export function prepareChart(
  rows: readonly ChartDatum[],
  input: ChartInputs,
  palette: Map<ChartValue, number>,
  otherLabel: string,
): ChartModel | undefined {
  const { type, x, y, color, statuses } = input;
  if (type === 'sankey') {
    const graph = sankeyGraph(input.nodes ?? [], input.links ?? []);
    return (
      graph && {
        bands: [],
        series: [],
        x: category,
        y: { field: 'value', type: 'quantitative' },
        sankey: graph,
      }
    );
  }
  if (!x || !rows.length) return undefined;
  if (type === 'histogram') {
    if (x.type !== 'quantitative') return undefined;
    const raw = rows.flatMap((row) => {
      const value = readDatum(row, x.field);
      return typeof value === 'number' ? [value] : [];
    });
    const bins = histogramBins(raw, input.domain, input.binWidth ?? undefined, input.bins);
    if (!bins.some(({ count }) => count)) return undefined;
    const markers = (input.markers ?? [])
      .filter(({ value }) => Number.isFinite(value))
      .slice(0, chartLimits.markers);
    const series: Series = { key: null, label: '', slot: 1 };
    return {
      x,
      y: number,
      histogram: { bins, markers },
      series: [series],
      bands: bins.map(({ start, end, count }) => ({
        category: start,
        values: [{ row: { start, end, count }, category: start, value: count, series }],
      })),
    };
  }
  if ((type === 'heatmap' || type === 'tracker') && y) {
    if (
      !color ||
      (type === 'heatmap' && !('type' in color)) ||
      (type === 'tracker' && (!statuses || Array.isArray(statuses)))
    )
      return undefined;
    return {
      x,
      y,
      bands: [],
      series: [],
      grid: prepareGrid(
        rows,
        x,
        y,
        color,
        type === 'tracker' ? statuses : undefined,
        input.summary,
      ),
    };
  }
  if (y?.type !== 'quantitative') return undefined;
  if (type === 'bar-list') {
    return { ...prepareBarList(rows, x, y, input.hrefField, input.allowedUrlOrigins), x, y };
  }
  if (type === 'radar') {
    if (!color || !isCategory(x)) return undefined;
    const items = new Set(rows.map((row) => readDatum(row, color.field) ?? null));
    if (items.has(null) || items.size < 2 || items.size > 3) return undefined;
    for (const key of palette.keys()) {
      if (!items.has(key)) palette.delete(key);
    }
    const available = [1, 2, 3].filter((slot) => ![...palette.values()].includes(slot));
    for (const key of items) {
      if (!palette.has(key)) palette.set(key, available.shift() ?? 1);
    }
  }
  const model = {
    ...prepareData(rows, type, x, y, type === 'funnel' ? undefined : color, palette, otherLabel),
    x,
    y,
  };

  if (type === 'funnel') {
    if (!isCategory(x)) return undefined;
    return {
      ...model,
      bands: model.bands.map((band) => ({
        ...band,
        values: band.values.filter(({ value }) => value >= 0),
      })),
    };
  }
  if (type === 'combo') {
    const line = input.line;
    if (!isCategory(x) || !line?.field.trim() || !line.label.trim()) return undefined;
    const barSeries = model.series[0];
    if (barSeries && !color) {
      barSeries.slot = 0;
      barSeries.label = y.title ?? y.field;
    }
    const overlaySeries = { key: line.label, label: line.label, slot: 1 };
    model.series.push(overlaySeries);
    const layer = prepareData(
      rows,
      type,
      x,
      { ...y, field: line.field, aggregate: 'mean' },
      undefined,
      new Map(),
      otherLabel,
    );
    const overlay = new Map(
      layer.bands.flatMap(({ category, values: [datum] }) =>
        datum ? [[category, { ...datum, series: overlaySeries }] as const] : [],
      ),
    );
    return { ...model, overlay };
  }
  if (type === 'radar') {
    const max = input.max ?? 100;
    const { bands, series } = model;
    const { axes } = input;
    const byCategory = new Map(bands.map((band) => [band.category, band]));
    if (
      !Number.isFinite(max) ||
      max <= 0 ||
      !radarAxesMatch(axes, byCategory.keys()) ||
      series.length < 2 ||
      series.length > 3 ||
      series.some(({ label }) => !label.trim()) ||
      bands.some(
        ({ values }) =>
          values.length !== series.length || values.some(({ value }) => value < 0 || value > max),
      )
    )
      return undefined;
    for (const band of bands) band.values.sort((a, b) => a.series.slot - b.series.slot);
    return { ...model, bands: axes.flatMap((axis) => byCategory.get(axis) ?? []), radarMax: max };
  }
  return model;
}
