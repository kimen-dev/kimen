import { chartValue, positionValue } from './chart-format';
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
}

export function aggregate(values: readonly number[], operation: ChartAggregate): number {
  if (operation === 'count') return values.length;
  if (operation === 'min') return values.reduce((min, value) => Math.min(min, value), Infinity);
  if (operation === 'max') return values.reduce((max, value) => Math.max(max, value), -Infinity);
  const total = values.reduce((sum, value) => sum + value, 0);
  return operation === 'mean' ? total / values.length : total;
}

function read(row: ChartDatum, field: string): ChartValue | undefined {
  return Object.hasOwn(row, field) ? row[field] : undefined;
}

export interface PreparedChartData {
  bands: Band[];
  series: Series[];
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
  const seriesByKey = new Map<ChartValue, Series>();
  const seriesLimit = type === 'scatter' ? 3 : 8;
  const groups = new Map<ChartValue, Band>();
  const collected = new Map<Datum, number[]>();
  const operation = y.aggregate ?? (type === 'donut' ? 'sum' : undefined);
  const xOperation = x.aggregate;

  for (const row of rows) {
    const category = chartValue(read(row, x.field), x);
    const value = y.aggregate === 'count' ? 1 : chartValue(read(row, y.field), y);
    if (category === undefined || typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (type === 'donut' && value <= 0) continue;

    const rawKey = type === 'donut' ? category : color ? (read(row, color.field) ?? null) : null;
    if (slots.size < seriesLimit && !slots.has(rawKey)) slots.set(rawKey, slots.size + 1);
    const slot = slots.get(rawKey) ?? 0;
    const key = slot === 0 ? null : rawKey;
    let series = seriesByKey.get(key);
    if (!series) {
      series = { key, label: slot === 0 ? otherLabel : String(rawKey ?? ''), slot };
      seriesByKey.set(key, series);
    }
    let band = groups.get(category);
    if (!band) {
      band = { category, values: [] };
      groups.set(category, band);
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
    datum.value = aggregate(values, operation);
    if (values.length > 1 || y.aggregate) {
      datum.row = {
        [x.field]: datum.category,
        ...(color ? { [color.field]: datum.series.key } : {}),
        [y.field]: datum.value,
      };
    }
  }
  let bands = [...groups.values()];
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
    series: [...seriesByKey.values()].sort((a, b) => (a.slot || 9) - (b.slot || 9)),
  };
}

export function chartColor(slot: number): string {
  return slot ? `var(--ki-chart-${String(slot)})` : 'var(--ki-chart-neutral)';
}
