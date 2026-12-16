import type {
  chartContracts,
  chartOrientations,
  chartUnits,
  measurementTones,
} from './chart-contract';

export type ChartType = keyof typeof chartContracts;
export type ChartValue = string | number | boolean | null;
export type ChartDatum = Readonly<Record<string, ChartValue>>;
export type ChartData =
  | { rows: readonly ChartDatum[]; source?: never }
  | { source: string; rows?: never };
export type ChartAggregate = 'sum' | 'mean' | 'count' | 'min' | 'max';

interface ChartNumberFormatOptions {
  notation?: 'standard' | 'compact';
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

type SimpleUnit = (typeof chartUnits)[number];
type ChartUnit = SimpleUnit | `${SimpleUnit}-per-${SimpleUnit}`;

type ChartNumberFormat = ChartNumberFormatOptions &
  (
    | { style?: 'decimal' | 'percent'; currency?: never; unit?: never }
    | { style?: 'currency'; currency: string; unit?: never }
    | { style: 'unit'; unit: ChartUnit; currency?: never }
  );

interface ChartDateFormat {
  dateStyle?: 'full' | 'long' | 'medium' | 'short';
  timeStyle?: 'full' | 'long' | 'medium' | 'short';
  timeZone?: string;
}

export interface ChartField {
  field: string;
}

export interface ChartSizeChannel extends ChartField {
  type?: 'quantitative';
  format?: ChartNumberFormat;
}

type CategoryChannel = ChartField & {
  title?: string;
  type: 'nominal' | 'ordinal';
};

type DateChannel = ChartField & {
  title?: string;
  type: 'temporal';
  format?: ChartDateFormat;
};

type NumberChannel = ChartField & {
  title?: string;
  type: 'quantitative';
  format?: ChartNumberFormat;
};

type PositionChannel = CategoryChannel | DateChannel | NumberChannel;
export type MeasureChannel = NumberChannel & { aggregate?: ChartAggregate };
type ScaleMeasureChannel = MeasureChannel & { zero?: boolean };

export type ChartChannel = CategoryChannel | DateChannel | ScaleMeasureChannel;
export type ChartOrientation = (typeof chartOrientations)[number];
export interface ChartLine extends ChartField {
  label: string;
}

export type ChartDomain = readonly [number, number];

export interface ChartMarker {
  label: string;
  value: number;
}

export interface ChartSankeyNode {
  id: string;
  label: string;
  column: number;
}

export interface ChartSankeyLink {
  source: string;
  target: string;
  value: number;
}

export type ChartSourceResolver = (source: string) => readonly ChartDatum[] | undefined;

export interface ChartStatus {
  label: string;
  tone: (typeof measurementTones)[number] | 'none';
}

// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style -- Stencil flattens a Record alias to its type arguments in generated API docs.
export interface ChartStatuses {
  readonly [key: string]: ChartStatus;
}

interface ChartProfiles {
  'chart-data': ChartData;
  'chart-category': CategoryChannel;
  'chart-position': PositionChannel;
  'chart-period': CategoryChannel | DateChannel;
  'chart-statuses': ChartStatuses;
  'chart-measure': MeasureChannel;
  'chart-scale-measure': ScaleMeasureChannel;
  'chart-field': ChartField;
  'chart-size': ChartSizeChannel;
  'chart-quantity': NumberChannel;
  'chart-line': ChartLine;
  'chart-domain': ChartDomain;
  'chart-axes': readonly string[];
  'chart-markers': readonly ChartMarker[];
  'chart-nodes': readonly ChartSankeyNode[];
  'chart-links': readonly ChartSankeyLink[];
  'bin-count': number;
  'positive-number': number;
  orientation: ChartOrientation;
  boolean: boolean;
  string: string;
}

type PropertyName<Name> = Name extends `${infer First}-${infer Rest}`
  ? `${First}${Capitalize<Rest>}`
  : Name;

type Properties<Profiles extends Record<string, keyof ChartProfiles>> = {
  [Name in keyof Profiles as PropertyName<Name>]: ChartProfiles[Profiles[Name]];
};

type Contract = typeof chartContracts;

/** Complete chart options, with the channels and data required by each plot. */
export type ChartSpec = {
  [Type in ChartType]: {
    type: Type;
    heading: string;
    description: string;
  } & Properties<Contract[Type]['required']> &
    Partial<Properties<Contract[Type]['optional']>>;
}[ChartType];
