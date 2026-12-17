import { magnitudeOf } from './chart-math';
import { chartValue, positionValue, scatterSize } from './chart-format';
import type {
  ChartAggregate,
  ChartChannel,
  ChartDatum,
  ChartField,
  ChartType,
  ChartValue,
} from './chart-types';

export interface Series {
  key: ChartValue;
  label: string;
  slot: number;
}

export interface Datum {
  row: ChartDatum;
  category: ChartValue;
  value: number;
  series: Series;
}

export interface Band {
  category: ChartValue;
  values: Datum[];
  missing?: Series[];
}

export function scatterSizeField(bands: readonly Band[], size?: ChartField): string | undefined {
  if (!size?.field) return undefined;
  if ('type' in size && size.type !== undefined && size.type !== 'quantitative') return undefined;
  const { field } = size;
  return bands.some(({ values }) => values.some(({ row }) => scatterSize(row, field) !== undefined))
    ? field
    : undefined;
}

export function aggregate(
  values: readonly number[],
  operation: ChartAggregate,
): number | undefined {
  if (operation === 'count') return values.length;
  if (!values.length) return undefined;
  if (operation === 'min') return values.reduce((min, value) => Math.min(min, value), Infinity);
  if (operation === 'max') return values.reduce((max, value) => Math.max(max, value), -Infinity);
  const total = values.reduce((sum, value) => sum + value, 0);
  if (Number.isFinite(total)) return operation === 'mean' ? total / values.length : total;

  const magnitude = magnitudeOf(values);
  const normalized = values.reduce((sum, value) => sum + value / magnitude, 0);
  const result = (operation === 'mean' ? normalized / values.length : normalized) * magnitude;
  return Number.isFinite(result) ? result : undefined;
}

export function readDatum(row: ChartDatum, field: string): ChartValue | undefined {
  return Object.hasOwn(row, field) ? row[field] : undefined;
}

export interface PreparedChartData {
  bands: Band[];
  series: Series[];
  links?: Map<ChartValue, string | undefined>;
}

export function prepareData(
  rows: readonly ChartDatum[],
  type: ChartType,
  x: ChartChannel,
  y: ChartChannel,
  color: ChartField | undefined,
  slots: Map<ChartValue, number>,
  otherLabel: string,
): PreparedChartData {
  const seriesBySlot = new Map<number, Series>();
  const slotOffset = type === 'combo' && color ? 2 : 1;
  const seriesLimit = type === 'scatter' ? 3 : 9 - slotOffset;
  const groups = new Map<ChartValue, Band>();
  const collected = new Map<Datum, number[]>();
  const yOperation = y.type === 'quantitative' ? y.aggregate : undefined;
  const operation = yOperation ?? (type === 'scatter' ? undefined : 'sum');
  const xOperation = x.type === 'quantitative' ? x.aggregate : undefined;

  for (const row of rows) {
    const category = chartValue(readDatum(row, x.field), x);
    const value = yOperation === 'count' ? 1 : chartValue(readDatum(row, y.field), y);
    if (category === undefined) continue;

    const rawKey =
      type === 'donut' ? category : color ? (readDatum(row, color.field) ?? null) : null;
    if (slots.size < seriesLimit && !slots.has(rawKey)) slots.set(rawKey, slots.size + slotOffset);
    const slot = slots.get(rawKey) ?? 0;
    let series = seriesBySlot.get(slot);
    if (!series) {
      series = {
        key: slot === 0 ? null : rawKey,
        label: slot === 0 ? otherLabel : String(rawKey ?? ''),
        slot,
      };
      seriesBySlot.set(slot, series);
    }
    let band = groups.get(category);
    if (!band) {
      band = { category, values: [] };
      groups.set(category, band);
    }
    if (typeof value !== 'number' || (type === 'donut' && value <= 0)) {
      band.missing ??= [];
      if (type === 'scatter' || !band.missing.includes(series)) band.missing.push(series);
      continue;
    }
    const existing = operation ? band.values.find((datum) => datum.series === series) : undefined;
    if (existing) {
      collected.get(existing)?.push(value);
    } else {
      const datum = { row, category, value, series };
      band.values.push(datum);
      if (operation) collected.set(datum, [value]);
    }
  }

  for (const [datum, values] of collected) {
    if (!operation) break;
    const value = aggregate(values, operation);
    if (value === undefined) {
      const band = groups.get(datum.category);
      if (band) {
        band.values = band.values.filter((entry) => entry !== datum);
        (band.missing ??= []).push(datum.series);
      }
      continue;
    }
    datum.value = value;
    if (values.length > 1 || yOperation) {
      datum.row = {
        [x.field]: datum.category,
        ...(color ? { [color.field]: datum.series.key } : {}),
        [y.field]: datum.value,
      };
    }
  }
  let bands = [...groups.values()];
  if (operation) {
    for (const band of bands) {
      if (band.missing)
        band.missing = band.missing.filter(
          (series) => !band.values.some((datum) => datum.series === series),
        );
    }
  }
  if (x.type === 'temporal' || x.type === 'quantitative') {
    bands.sort((a, b) => positionValue(a.category) - positionValue(b.category));
  }
  if (xOperation && x.type === 'quantitative' && type === 'scatter') {
    const grouped = new Map<Series, Map<number, Datum[]>>();
    for (const datum of bands.flatMap((band) => band.values)) {
      let measures = grouped.get(datum.series);
      if (!measures) {
        measures = new Map();
        grouped.set(datum.series, measures);
      }
      const values = measures.get(datum.value) ?? [];
      values.push(datum);
      measures.set(datum.value, values);
    }
    bands = [...grouped.values()]
      .flatMap((measures) =>
        [...measures.values()].flatMap((values) => {
          const first = values[0];
          if (!first) return [];
          const category = aggregate(
            values.map((value) => Number(value.category)),
            xOperation,
          );
          if (category === undefined) return [];
          return [
            {
              category,
              values: [{ ...first, category, row: { ...first.row, [x.field]: category } }],
            },
          ];
        }),
      )
      .sort((a, b) => a.category - b.category);
  }
  return {
    bands,
    series: [...seriesBySlot.values()].sort((a, b) => (a.slot || 9) - (b.slot || 9)),
  };
}

export function chartColor(slot: number): string {
  return slot ? `var(--ki-chart-${String(slot)})` : 'var(--ki-chart-neutral)';
}
