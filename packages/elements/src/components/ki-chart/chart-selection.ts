import type { Datum } from './chart-data';
import type { ChartDatum, ChartValue } from './chart-types';

interface ChartSelection {
  datum: ChartDatum;
  category: Exclude<ChartValue, null>;
  series: Exclude<ChartValue, null>;
  value: number;
}

/** The selection payload is identical for a chart mark and a data alternative. */
export function chartSelection(datum: Datum | undefined): ChartSelection | undefined {
  if (datum?.category == null) return undefined;
  return {
    datum: datum.row,
    category: datum.category,
    series: datum.series.key ?? datum.series.label,
    value: datum.value,
  };
}
