import { formatExactNumber } from '../../utils/format-exact-number';
import { aggregate, scatterSizeField } from './chart-data';
import type { DonutModel } from './chart-donut';
import { channelFormatter, scatterSize } from './chart-format';
import { funnelRatios } from './chart-funnel';
import { gridText } from './chart-grid';
import { histogramRange } from './chart-histogram';
import type { PlotTarget } from './chart-layout';
import type { ChartModel } from './chart-model';
import type { PlotOptions } from './chart-plot';
import type { ChartDatum } from './chart-types';

type ChartReadingOptions = PlotOptions & {
  summary?: { field: string } | undefined;
  noDataLabel: string;
  missingValueLabel: string;
  legendLabel: string;
  rangeLabel: string;
  countLabel: string;
  referenceLabel: string;
  sourceLabel: string;
  targetLabel: string;
  valueLabel: string;
  shareLabel: string;
  conversionLabel: string;
  dropOffLabel: string;
  totalLabel: string;
};

function advancedTable(model: ChartModel, options: ChartReadingOptions, locale?: string) {
  const { histogram, sankey, bands, x, y } = model;
  const value = channelFormatter(y, locale);
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const ratio = (value: number | undefined) =>
    value === undefined ? options.missingValueLabel : percent.format(value);
  if (histogram) {
    const range = channelFormatter(x, locale, 'precise');
    const format = channelFormatter(x, locale);
    return {
      numericColumns: [true, true, true],
      columns: [
        x.title ?? options.rangeLabel,
        options.countLabel,
        ...(histogram.markers.length ? [options.referenceLabel] : []),
      ],
      rows: [
        ...histogram.bins.map((bin) => [
          histogramRange(bin, range),
          value(bin.count),
          ...(histogram.markers.length ? [options.missingValueLabel] : []),
        ]),
        ...histogram.markers.map((marker) => [
          marker.label,
          options.missingValueLabel,
          format(marker.value),
        ]),
      ],
    };
  }
  if (sankey) {
    const names = new Map(sankey.columns.flat().map(({ id, label }) => [id, label]));
    return {
      numericColumns: [false, false, true, true],
      columns: [options.sourceLabel, options.targetLabel, options.valueLabel, options.shareLabel],
      rows: sankey.links.map((link) => [
        names.get(link.source),
        names.get(link.target),
        value(link.value),
        ratio(link.value / sankey.divisor / sankey.total),
      ]),
    };
  }
  if (options.type === 'funnel') {
    const category = channelFormatter(x, locale);
    return {
      numericColumns: [false, true, true, true, true],
      columns: [
        x.title ?? x.field,
        y.title ?? y.field,
        options.shareLabel,
        options.conversionLabel,
        options.dropOffLabel,
      ],
      rows: bands.map((band, index) => {
        const data = band.values[0];
        const { share, conversion, drop } = funnelRatios(bands, index);
        return [
          category(band.category),
          data ? value(data.value) : options.missingValueLabel,
          ratio(share),
          ratio(conversion),
          ratio(drop),
        ];
      }),
    };
  }
  return undefined;
}

interface ChartReading {
  columns: (string | undefined)[];
  numericColumns: boolean[];
  legend: { slot: number; line: boolean; label: string; value?: string | undefined }[];
  tableRows: (string | undefined)[][] | undefined;
  details: (
    target: PlotTarget,
  ) => { label: string | undefined; text: string; slot: number | undefined }[];
}

export function chartReading(
  options: ChartReadingOptions,
  model: ChartModel | undefined,
  donut: DonutModel | undefined,
  tableOpen: boolean,
  locale?: string,
): ChartReading {
  const { type, color, noDataLabel, missingValueLabel: missing } = options;
  const { x, y, grid } = model ?? {};
  const tracker = type === 'tracker';
  const summaryField = tracker ? options.summary?.field : undefined;
  const xText = x ? channelFormatter(x, locale) : String;
  const yText = y ? channelFormatter(y, locale) : String;
  const measure = color && 'type' in color ? channelFormatter(color, locale) : String;
  const share = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const valueText = (value: number | undefined) => (value === undefined ? missing : yText(value));
  const fields = model?.series ?? [];
  const size =
    type === 'scatter' && model ? scatterSizeField(model.bands, options.size) : undefined;
  const formatSize = size ? formatExactNumber(locale) : String;
  const sizeText = (row: ChartDatum) => {
    const value = size ? scatterSize(row, size) : undefined;
    return value === undefined ? missing : formatSize(value);
  };
  const hasSeries = color !== undefined || type === 'combo';
  const advanced = tableOpen && model ? advancedTable(model, options, locale) : undefined;
  const itemLabel = type === 'scatter' ? options.label : undefined;
  const hasSeriesColumn = hasSeries && type !== 'donut';
  const numericColumns =
    advanced?.numericColumns ??
    (grid
      ? [y?.type === 'quantitative', x?.type === 'quantitative', !tracker]
      : [
          ...(itemLabel ? [false] : []),
          x?.type === 'quantitative',
          ...(hasSeriesColumn ? [false] : []),
          true,
          true,
        ]);
  const columns =
    advanced?.columns ??
    (grid
      ? [
          y?.title ?? y?.field,
          x?.title ?? x?.field,
          color && 'title' in color ? (color.title ?? color.field) : color?.field,
          ...(summaryField ? [summaryField] : []),
        ]
      : [
          ...(options.label && type === 'scatter' ? [options.label.field] : []),
          x?.title ?? x?.field,
          ...(hasSeries && type !== 'donut' ? [options.color?.field ?? options.legendLabel] : []),
          y?.title ?? y?.field,
          ...(size ? [size] : []),
          ...(type === 'donut' ? [options.shareLabel] : []),
        ]);
  const legend = donut
    ? donut.parts.map((part) => ({
        slot: part.slot,
        line: false,
        label: part.label ?? xText(part.category),
        value: `${valueText(part.value)} · ${share.format(part.share)}`,
      }))
    : fields.length > 1
      ? fields.map((item) => ({
          ...item,
          value: undefined,
          line: type === 'combo' && item === fields.at(-1),
        }))
      : [];
  const tableRows =
    advanced?.rows ??
    (tableOpen
      ? grid
        ? grid.cells.map((cell) => [
            yText(cell.row),
            xText(cell.column),
            gridText(cell, tracker, noDataLabel, measure),
            ...(summaryField ? [grid.summaries.get(cell.row) ?? missing] : []),
          ])
        : donut
          ? donut.table.map((part) => [
              xText(part.category),
              valueText(part.value),
              part.value === undefined ? missing : share.format(part.share),
            ])
          : model?.bands.flatMap(({ category, values, missing: gaps }) => {
              const line = model.overlay?.get(category);
              const entries = line ? [...values, line] : values;
              const missingSeries =
                model.overlay && !line ? [...(gaps ?? []), ...fields.slice(-1)] : gaps;
              return [
                ...entries.map((datum) => [
                  ...(options.label && type === 'scatter'
                    ? [
                        Object.hasOwn(datum.row, options.label.field)
                          ? String(datum.row[options.label.field])
                          : missing,
                      ]
                    : []),
                  xText(category),
                  ...(hasSeries ? [datum.series.label] : []),
                  yText(datum.value),
                  ...(size ? [sizeText(datum.row)] : []),
                ]),
                ...(missingSeries ?? []).map((series) => [
                  ...(options.label && type === 'scatter' ? [missing] : []),
                  xText(category),
                  ...(hasSeries ? [series.label] : []),
                  missing,
                  ...(size ? [missing] : []),
                ]),
              ];
            })
      : undefined);
  const details = ({ values, summary, text, rowSummary, extra }: PlotTarget) => {
    if (text !== undefined)
      return [text, rowSummary]
        .filter((entry): entry is string => entry !== undefined)
        .map((entry) => ({ label: undefined, text: entry, slot: undefined }));
    if (summary) {
      return [
        {
          label: undefined,
          text: `${valueText(summary.value)} · ${share.format(summary.share)}`,
          slot: undefined,
        },
      ];
    }
    return [
      ...(!values.length ? [{ label: undefined, text: missing, slot: undefined }] : []),
      ...values.flatMap((datum) => [
        ...(type === 'scatter'
          ? [{ label: x?.title ?? x?.field, text: xText(datum.category), slot: undefined }]
          : []),
        {
          label: type === 'scatter' ? (y?.title ?? y?.field) : datum.series.label,
          text: yText(datum.value),
          slot: fields.length > 1 ? datum.series.slot : undefined,
        },
        ...(size ? [{ label: size, text: sizeText(datum.row), slot: undefined }] : []),
      ]),
      ...(extra ?? []).map((value) => ({ ...value, slot: undefined })),
      ...(type === 'bar' && options.stacked && values.length > 1
        ? [
            {
              label: options.totalLabel,
              text: valueText(
                aggregate(
                  values.map((datum) => datum.value),
                  'sum',
                ),
              ),
              slot: undefined,
            },
          ]
        : []),
    ];
  };
  return { columns, numericColumns, legend, tableRows, details };
}
