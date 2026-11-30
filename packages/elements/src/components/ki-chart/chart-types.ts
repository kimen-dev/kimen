export type ChartType = 'bar' | 'line' | 'area' | 'scatter' | 'donut';
export type ChartValue = string | number | boolean | null;
export type ChartDatum = Readonly<Record<string, ChartValue>>;
export type ChartData =
  | { rows: readonly ChartDatum[]; source?: never }
  | { source: string; rows?: never };
export type ChartAggregate = 'sum' | 'mean' | 'count' | 'min' | 'max';
export type ChartFieldType = 'nominal' | 'ordinal' | 'quantitative' | 'temporal';

export interface ChartNumberFormat {
  style?: 'decimal' | 'currency' | 'percent' | 'unit';
  currency?: string;
  unit?: string;
  notation?: 'standard' | 'compact';
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

export interface ChartDateFormat {
  dateStyle?: 'full' | 'long' | 'medium' | 'short';
  timeStyle?: 'full' | 'long' | 'medium' | 'short';
  timeZone?: string;
}

export interface ChartField {
  field: string;
}

export type ChartChannel = ChartField & {
  aggregate?: ChartAggregate;
  zero?: boolean;
  title?: string;
} & (
    | { type: 'quantitative'; format?: ChartNumberFormat }
    | { type: 'temporal'; format?: ChartDateFormat }
    | { type: 'nominal' | 'ordinal'; format?: never }
  );

export type ChartOrientation = 'vertical' | 'horizontal';
export type ChartSourceResolver = (source: string) => readonly ChartDatum[] | undefined;

interface ChartOptions {
  bar: { orientation?: ChartOrientation; stacked?: boolean; highlight?: string };
  line: { stacked?: never };
  area: { stacked?: never };
  scatter: { size?: ChartField; label?: ChartField };
  donut: { centerLabel?: string };
}

/** A complete chart specification. The axes and data contract are shared by every plot type. */
export type ChartSpec = {
  [Type in ChartType]: {
    type: Type;
    heading: string;
    description: string;
    data: ChartData;
    x: ChartChannel;
    y: ChartChannel;
    color?: ChartField;
  } & ChartOptions[Type];
}[ChartType];
