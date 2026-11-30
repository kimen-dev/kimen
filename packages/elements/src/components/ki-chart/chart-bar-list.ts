import { absoluteHttpOrigin, offendingScheme } from '../../utils/url-scheme';
import { prepareData, type Datum, type PreparedChartData } from './chart-data';
import { chartValue } from './chart-format';
import { extent, linear } from './chart-math';
import type { ChartChannel, ChartDatum, ChartField, ChartValue } from './chart-types';

export function prepareBarList(
  rows: readonly ChartDatum[],
  x: ChartChannel,
  y: ChartChannel,
  href?: ChartField,
  origins?: readonly string[],
): PreparedChartData {
  const { bands, series } = prepareData(rows, 'bar-list', x, y, undefined, new Map(), '');
  const links = new Map<ChartValue, string | undefined>();
  if (href) {
    for (const row of rows) {
      const category = chartValue(Object.hasOwn(row, x.field) ? row[x.field] : undefined, x);
      if (category === undefined) continue;
      const value = Object.hasOwn(row, href.field) ? row[href.field] : undefined;
      const origin =
        typeof value === 'string' && origins !== undefined ? absoluteHttpOrigin(value) : null;
      const link =
        typeof value === 'string' &&
        value.trim() &&
        !offendingScheme(value) &&
        (origins === undefined ||
          (Array.isArray(origins) && origin !== null && origins.includes(origin)))
          ? value
          : undefined;
      links.set(category, !links.has(category) || links.get(category) === link ? link : undefined);
    }
  }
  bands.sort((a, b) => (b.values[0]?.value ?? -Infinity) - (a.values[0]?.value ?? -Infinity));
  return { bands, series, links };
}

interface RankedRow {
  category: ChartValue;
  values: Datum[];
  start: number;
  size: number;
  href: string | undefined;
}

export function rankedRows(model: PreparedChartData): RankedRow[] {
  const domain = extent(
    model.bands.flatMap(({ values }) => values.map(({ value }) => value)),
    true,
  );
  const scale = domain[0] === domain[1] ? () => 0 : linear(domain, [0, 100]);
  const zero = scale(0);
  return model.bands.map(({ category, values }) => {
    const value = values[0]?.value;
    const width = scale(value ?? 0);
    return {
      category,
      values,
      start: Math.min(zero, width),
      size: Math.abs(width - zero),
      href: model.links?.get(category),
    };
  });
}
