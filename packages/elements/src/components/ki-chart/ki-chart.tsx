import '../../../icons/circle-check.js';
import '../../../icons/circle-x.js';
import '../../../icons/triangle-alert.js';

import {
  Component,
  Element,
  Event,
  Listen,
  Prop,
  State,
  Watch,
  h,
  type EventEmitter,
} from '@stencil/core';
import { resolveOverlayPosition } from '../../utils/anchored-overlay-position';
import { formatLocale } from '../../utils/format-locale';
import { rankedRows } from './chart-bar-list';
import { aggregate, chartColor, type Datum } from './chart-data';
import { donutParts } from './chart-donut';
import { channelFormatter, scatterSize } from './chart-format';
import { gridIndex, gridLegend, gridText } from './chart-grid';
import { funnelRatios } from './chart-funnel';
import { histogramRange } from './chart-histogram';
import { chartLabels, prepareChart, type ChartModel } from './chart-model';
import { hitTest, type PlotTarget } from './chart-layout';
import { nextIndex, type Point } from './chart-math';
import { drawPlot, plotContext, plotHeight } from './chart-plot';
import { isSvgNode, type SvgChild } from './chart-svg';
import type {
  ChartChannel,
  ChartData,
  ChartDatum,
  ChartField,
  ChartDomain,
  ChartLine,
  ChartMarker,
  ChartSankeyNode,
  ChartSankeyLink,
  ChartOrientation,
  ChartSourceResolver,
  ChartSpec,
  ChartStatuses,
  ChartType,
  ChartValue,
  MeasureChannel,
} from './chart-types';

/** Complete input for a chart, discriminated by plot type. */
export type KiChartSpec = ChartSpec;

const statusIcons = {
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-x',
  none: undefined,
} as const;

type PaintedSvg = ReturnType<typeof h> | string | null | PaintedSvg[];

function paintSvg(child: SvgChild): PaintedSvg {
  if (isSvgNode(child)) {
    const { attributes, tag, children } = child;
    const { fill, class: className } = attributes;
    const mark = className === 'bar' || className === 'slice';
    const props = mark ? { ...attributes, style: { '--_series': fill } } : attributes;
    // Stencil accepts nested child arrays at runtime. Passing one array keeps the
    // number of function arguments bounded for large plots.
    return h(tag, props, children.map(paintSvg) as unknown as ReturnType<typeof h>);
  }
  if (Array.isArray(child)) return (child as readonly SvgChild[]).map(paintSvg);
  return typeof child === 'number' || typeof child === 'string' ? String(child) : null;
}

function seriesPattern(slot: number) {
  return { angle: (slot % 4) * 45, spacing: 4 + Math.floor(slot / 4) * 2 };
}

function swatchStyle(slot: number) {
  const { angle, spacing } = seriesPattern(slot);
  return {
    '--_series': chartColor(slot),
    '--_swatch-angle': `${String(angle + 90)}deg`,
    '--_swatch-step': `${String(spacing)}px`,
  };
}

/**
 * Displays data in a responsive SVG with keyboard inspection and a data table.
 *
 * @whenToUse Compare categories, trends, relationships, distributions, scores or flows.
 * @whenNotToUse For a single statistic or measures requiring different y scales.
 * @catalogAction ki-select
 * @part card - Chart surface and outline.
 * @part heading - Chart title.
 * @part description - Finding described by the chart author.
 * @part legend - Series or donut legend.
 * @part plot - Focusable plot surface.
 * @part tooltip - Popup with the active values.
 * @part table - Accessible table of chart values.
 */
@Component({ tag: 'ki-chart', styleUrl: 'ki-chart.css', shadow: true })
export class KiChart {
  @Element() private host!: HTMLElement;

  /** Plot form.
   * @catalogRequired
   */
  @Prop() type!: ChartType;

  /** Name of the chart.
   * @catalogRequired
   */
  @Prop() heading!: string;

  /** Finding the chart communicates.
   * @catalogRequired
   */
  @Prop() description!: string;

  /** Heading level in the surrounding document. Defaults to 3. */
  @Prop() headingLevel = 3;

  /** Inline rows or the name of a dataset supplied by the host.
   * @catalogStructured chart-data
   */
  @Prop({ attribute: null }) data?: ChartData;

  /** Category, time or numeric position channel.
   * @catalogStructured chart-channel
   */
  @Prop({ attribute: null }) x?: ChartChannel;

  /** Measure channel, or row category for a heatmap or tracker.
   * @catalogStructured chart-channel
   */
  @Prop({ attribute: null }) y?: ChartChannel;

  /** Series or tracker status field, or quantitative heatmap measure.
   * @catalogStructured chart-color
   */
  @Prop({ attribute: null }) color?: ChartField | MeasureChannel;

  /** Bar-list field containing optional HTTP(S) or relative destinations.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) hrefField?: ChartField;

  /** Record of tracker statuses keyed by data value, each with a label and tone.
   * @catalogStructured chart-statuses
   */
  @Prop({ attribute: null }) statuses?: ChartStatuses;

  /** Tracker field containing a short summary for each row.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) summary?: ChartField;

  /** Heatmap scale caption at the lowest value. Defaults to the formatted minimum. */
  @Prop() lowLabel?: string;

  /** Heatmap scale caption at the highest value. Defaults to the formatted maximum. */
  @Prop() highLabel?: string;

  /** Words for an unreported matrix coordinate. Defaults to No data. */
  @Prop() noDataLabel = 'No data';

  /** Message for a matrix too large to plot. */
  @Prop() denseLabel = 'This chart has too many cells to plot. Open View data to read the values.';

  /** Scatter field for dot area. Omit for fixed-size dots.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) size?: ChartField;

  /** Scatter field for the item name in the tooltip and table.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) label?: ChartField;

  /** Combo overlay field and label. It inherits the bar measure’s unit and format.
   * @catalogStructured chart-line
   */
  @Prop({ attribute: null }) line?: ChartLine;

  /** Histogram bin count when bin-width is omitted. Defaults to 10. */
  @Prop() bins?: number;

  /** Positive histogram interval width. Takes precedence over bins. */
  @Prop() binWidth?: number;

  /** Fixed, increasing histogram endpoints. Values outside are excluded.
   * @catalogStructured chart-domain
   */
  @Prop({ attribute: null }) domain?: ChartDomain;

  /** Histogram reference values with short labels.
   * @catalogStructured chart-markers
   */
  @Prop({ attribute: null }) markers?: readonly ChartMarker[];

  /** Ordered radar score names. List each of the five to eight x categories once.
   * @catalogStructured chart-axes
   */
  @Prop({ attribute: null }) axes?: readonly string[];

  /** Positive upper endpoint of the radar scale. Defaults to 100. */
  @Prop() max?: number;

  /** Sankey nodes with unique IDs, names and zero-based columns.
   * @catalogStructured chart-nodes
   */
  @Prop({ attribute: null }) nodes?: readonly ChartSankeyNode[];

  /** Positive Sankey flows between IDs in increasing column order.
   * @catalogStructured chart-links
   */
  @Prop({ attribute: null }) links?: readonly ChartSankeyLink[];

  /** Trusted host callback for named data. Replace the callback or data to refresh the dataset. */
  @Prop({ attribute: null }) resolveSource?: ChartSourceResolver;

  /** Trusted host origin allowlist for destinations in resolved rankings. Omit for scheme-only policy. */
  @Prop({ attribute: null }) allowedUrlOrigins?: readonly string[];

  /** Stack bar segments within a category. Defaults to false. */
  @Prop() stacked = false;

  /** Bar, ranked or funnel category to emphasize, or Sankey node ID or name. */
  @Prop() highlight?: string;

  /** Bar direction. Use horizontal for long category labels. Defaults to vertical. */
  @Prop() orientation: ChartOrientation = 'vertical';

  /** Optional caption underneath the donut total. */
  @Prop() centerLabel?: string;

  /** Disclosed data action label. Defaults to View data. */
  @Prop() viewDataLabel = 'View data';

  /** Open data action label. Defaults to Hide data. */
  @Prop() hideDataLabel = 'Hide data';

  /** Accessible name of the legend. Defaults to Legend. */
  @Prop() legendLabel = 'Legend';

  /** Accessible description of the group role. Defaults to chart. */
  @Prop() chartRoleLabel = 'chart';

  /** Screen reader instructions for value inspection. */
  @Prop() keyboardLabel = 'Use the arrow keys to inspect values. Press Enter to select a value.';

  /** Message when no rows can be plotted. Defaults to No data to display. */
  @Prop() emptyLabel = 'No data to display';

  /** Label for combined categories. Defaults to Other. */
  @Prop() otherLabel = 'Other';

  /** Share label for donut, funnel and Sankey. Defaults to Share. */
  @Prop() shareLabel: string = chartLabels.shareLabel;

  /** Funnel conversion label. */
  @Prop() conversionLabel: string = chartLabels.conversionLabel;

  /** Funnel drop-off label. */
  @Prop() dropOffLabel: string = chartLabels.dropOffLabel;

  /** Histogram range column label. */
  @Prop() rangeLabel: string = chartLabels.rangeLabel;

  /** Histogram count column label. */
  @Prop() countLabel: string = chartLabels.countLabel;

  /** Histogram reference measurement column label. */
  @Prop() referenceLabel: string = chartLabels.referenceLabel;

  /** Sankey source column label. */
  @Prop() sourceLabel: string = chartLabels.sourceLabel;

  /** Sankey destination column label. */
  @Prop() targetLabel: string = chartLabels.targetLabel;

  /** Sankey flow volume column label. */
  @Prop() valueLabel: string = chartLabels.valueLabel;

  /** Combined stack value label. Defaults to Total. */
  @Prop() totalLabel = 'Total';

  /** Fallback for missing or unrepresentable values. Defaults to an em dash. */
  @Prop() missingValueLabel = '—';

  /** Picks a datum using the mouse or Enter, with its scalar category, series and value. */
  @Event({ eventName: 'ki-select' }) kiSelect!: EventEmitter<{
    datum: ChartDatum;
    category: Exclude<ChartValue, null>;
    series: Exclude<ChartValue, null>;
    value: number;
  }>;

  @State() private width = 0;
  @State() private minTargetSize = 24;
  @State() private keyboardIndex = -1;
  @State() private pointerIndex = -1;
  @State() private announced = '';
  @State() private tableOpen = false;
  @State() private model: ChartModel | undefined;

  private palette = new Map<ChartValue, number>();
  private plot: HTMLDivElement | undefined;
  private scroller: HTMLDivElement | undefined;
  private svg: SVGSVGElement | undefined;
  private observer?: ResizeObserver;
  private observed: HTMLDivElement | undefined;
  private targetProbe: HTMLSpanElement | undefined;
  private observedTarget: HTMLSpanElement | undefined;
  private tooltip: HTMLDivElement | undefined;
  private tooltipAnchor: HTMLElement | undefined;
  private tooltipPoint: Point | undefined;

  componentWillLoad() {
    this.updateData();
  }

  componentDidRender() {
    if (this.plot !== this.observed || this.targetProbe !== this.observedTarget) {
      this.observer?.disconnect();
      this.observed = this.plot;
      this.observedTarget = this.targetProbe;
      if (this.plot) {
        this.observer = new ResizeObserver((entries) => {
          for (const { target, contentRect } of entries) {
            if (target === this.observed) this.width = Math.floor(contentRect.width);
            else this.minTargetSize = Math.max(24, Math.ceil(contentRect.width));
          }
        });
        this.observer.observe(this.plot);
        if (this.observedTarget) this.observer.observe(this.observedTarget);
      }
    }
    this.positionTooltip();
  }

  private positionTooltip() {
    const { tooltip, plot, svg, tooltipPoint, tooltipAnchor } = this;
    if (!tooltip || !plot || (!svg && !tooltipAnchor)) return;
    const plotRect = plot.getBoundingClientRect();
    const rect = (tooltipAnchor ?? svg)?.getBoundingClientRect();
    if (!rect || (!tooltipPoint && !tooltipAnchor)) return;
    const point = tooltipAnchor ? [rect.width / 2, rect.height / 2] : tooltipPoint;
    const left = (point?.[0] ?? 0) + rect.left - plotRect.left;
    const top = (point?.[1] ?? 0) + rect.top - plotRect.top;
    const rtl = this.host.matches(':dir(rtl)');
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const offset = Number.parseFloat(
      getComputedStyle(tooltip).getPropertyValue('--ki-tooltip-offset'),
    );
    const position = resolveOverlayPosition({
      placement: 'top',
      dir: rtl ? 'rtl' : 'ltr',
      triggerRect: { left, top, right: left, bottom: top, width: 0, height: 0 },
      popupRect: { left: 0, top: 0, right: width, bottom: height, width, height },
      viewport: { width: plot.clientWidth, height: plot.clientHeight },
      offset: Number.isFinite(offset) ? offset : 8,
    });
    tooltip.style.insetInlineStart = `${String(rtl ? plot.clientWidth - position.x - width : position.x)}px`;
    tooltip.style.insetBlockStart = `${String(position.y)}px`;
  }

  connectedCallback() {
    if (this.observed) this.observer?.observe(this.observed);
    if (this.observedTarget) this.observer?.observe(this.observedTarget);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
  }

  @Watch('type')
  @Watch('color')
  private resetPalette() {
    this.palette.clear();
    this.updateData();
  }

  @Watch('allowedUrlOrigins')
  @Watch('hrefField')
  @Watch('statuses')
  @Watch('summary')
  @Watch('data')
  @Watch('x')
  @Watch('y')
  @Watch('line')
  @Watch('bins')
  @Watch('binWidth')
  @Watch('domain')
  @Watch('markers')
  @Watch('axes')
  @Watch('max')
  @Watch('nodes')
  @Watch('links')
  @Watch('resolveSource')
  @Watch('otherLabel')
  private updateData() {
    this.clear();
    const data = this.data;
    const rows = data?.rows ?? (data?.source ? this.resolveSource?.(data.source) : undefined);
    this.model = prepareChart(Array.isArray(rows) ? rows : [], this, this.palette, this.otherLabel);
  }

  private showTable = () => {
    this.tableOpen = !this.tableOpen;
  };

  private clear = () => {
    this.pointerIndex = -1;
    this.clearKeyboard();
  };

  private clearKeyboard = () => {
    this.keyboardIndex = -1;
    this.announced = '';
  };

  @Listen('keydown', { target: 'document' })
  protected dismissPointerPopup(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.pointerIndex >= 0) this.clear();
  }

  private select(datum: Datum | undefined) {
    if (datum && datum.category !== null) {
      this.kiSelect.emit({
        datum: datum.row,
        category: datum.category,
        series: datum.series.key ?? datum.series.label,
        value: datum.value,
      });
    }
  }

  private reveal(point: Point) {
    if (!this.scroller || !this.svg) return;
    const view = this.scroller.getBoundingClientRect();
    const position = this.svg.getBoundingClientRect().left + point[0];
    const nearest = Math.min(view.right, Math.max(view.left, position));
    if (position !== nearest)
      this.scroller.scrollBy({ left: position - nearest, behavior: 'instant' });
  }

  private advancedTable(model: ChartModel, locale?: string) {
    const { histogram, sankey, bands, x, y } = model;
    const value = channelFormatter(y, locale);
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
    const ratio = (value: number | undefined) =>
      value === undefined ? this.missingValueLabel : percent.format(value);
    if (histogram) {
      const range = channelFormatter(x, locale, 'precise');
      const format = channelFormatter(x, locale);
      return {
        columns: [
          x.title ?? this.rangeLabel,
          this.countLabel,
          ...(histogram.markers.length ? [this.referenceLabel] : []),
        ],
        rows: [
          ...histogram.bins.map((bin) => [
            histogramRange(bin, range),
            value(bin.count),
            ...(histogram.markers.length ? [this.missingValueLabel] : []),
          ]),
          ...histogram.markers.map((marker) => [
            marker.label,
            this.missingValueLabel,
            format(marker.value),
          ]),
        ],
      };
    }
    if (sankey) {
      const names = new Map(sankey.columns.flat().map(({ id, label }) => [id, label]));
      return {
        columns: [this.sourceLabel, this.targetLabel, this.valueLabel, this.shareLabel],
        rows: sankey.links.map((link) => [
          names.get(link.source),
          names.get(link.target),
          value(link.value),
          ratio(link.value / sankey.divisor / sankey.total),
        ]),
      };
    }
    if (this.type === 'funnel') {
      const category = channelFormatter(x, locale);
      return {
        columns: [
          x.title ?? x.field,
          y.title ?? y.field,
          this.shareLabel,
          this.conversionLabel,
          this.dropOffLabel,
        ],
        rows: bands.map((band, index) => {
          const data = band.values[0];
          const { share, conversion, drop } = funnelRatios(bands, index);
          return [
            category(band.category),
            data ? value(data.value) : this.missingValueLabel,
            ratio(share),
            ratio(conversion),
            ratio(drop),
          ];
        }),
      };
    }
    return undefined;
  }

  render() {
    const { type, model, color, noDataLabel } = this;
    const { x, y } = model ?? {};
    const grid = model?.grid;
    const tracker = type === 'tracker';
    const summaryField = tracker ? this.summary?.field : undefined;
    const list = type === 'bar-list';
    const ranked = list && model ? rankedRows(model) : undefined;
    const rtl = this.host.matches(':dir(rtl)');
    const locale = formatLocale(this.host);
    const xText = x ? channelFormatter(x, locale) : String;
    const yText = y ? channelFormatter(y, locale) : String;
    const measure = color && 'type' in color ? channelFormatter(color, locale) : String;
    const matrixLegend =
      grid && !grid.tooDense
        ? gridLegend(grid, tracker, noDataLabel, measure, this.lowLabel, this.highLabel)
        : [];
    const share = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
    const donut =
      type === 'donut' && model && x && y
        ? donutParts(model.bands, this.otherLabel, x, y)
        : undefined;
    const missing = this.missingValueLabel;
    const valueText = (value: number | undefined) => (value === undefined ? missing : yText(value));
    const activeIndex = this.pointerIndex >= 0 ? this.pointerIndex : this.keyboardIndex;
    const width = Math.max(1, this.width);
    const height = plotHeight(
      type,
      this.orientation,
      model?.bands.length ?? 0,
      model,
      this.minTargetSize,
    );
    const context =
      model && this.width && x && y && !list
        ? plotContext(model, width, height, rtl, x, y, locale)
        : undefined;
    const plot =
      context && x && y
        ? drawPlot(context, this, x, y, activeIndex, donut, model, this.minTargetSize)
        : undefined;
    const plotWidth = plot?.width ?? width;
    const targets = ranked
      ? ranked.map(
          ({ category, values }): PlotTarget => ({
            title: xText(category),
            values,
            point: [0, 0],
          }),
        )
      : (plot?.targets ?? []);
    const active = targets[activeIndex];
    this.tooltipPoint = active?.point;
    this.tooltipAnchor =
      ranked && active ? this.plot?.querySelectorAll('li')[activeIndex] : undefined;
    const fields = model?.series ?? [];
    const size = type === 'scatter' ? this.size?.field : undefined;
    const hasSeries = this.color !== undefined || type === 'combo';
    const hasRows = Boolean(grid?.cells.length ?? model?.sankey ?? model?.bands.length);
    const hasMarks = grid
      ? hasRows && !grid.tooDense
      : list
        ? hasRows
        : (type !== 'scatter' || x?.type === 'quantitative') &&
          (donut
            ? donut.parts.length > 0
            : model?.sankey !== undefined ||
              (model?.overlay?.size ?? 0) > 0 ||
              model?.bands.some((band) => band.values.length > 0) === true);
    const advancedTable = this.tableOpen && model ? this.advancedTable(model, locale) : undefined;
    const columns =
      advancedTable?.columns ??
      (grid
        ? [
            y?.title ?? y?.field,
            x?.title ?? x?.field,
            color && 'title' in color ? (color.title ?? color.field) : color?.field,
            ...(summaryField ? [summaryField] : []),
          ]
        : [
            ...(this.label && type === 'scatter' ? [this.label.field] : []),
            x?.title ?? x?.field,
            ...(hasSeries && type !== 'donut' ? [this.color?.field ?? this.legendLabel] : []),
            y?.title ?? y?.field,
            ...(size ? [size] : []),
            ...(type === 'donut' ? [this.shareLabel] : []),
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
      advancedTable?.rows ??
      (this.tableOpen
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
                    ...(this.label && type === 'scatter'
                      ? [
                          Object.hasOwn(datum.row, this.label.field)
                            ? String(datum.row[this.label.field])
                            : missing,
                        ]
                      : []),
                    xText(category),
                    ...(hasSeries ? [datum.series.label] : []),
                    yText(datum.value),
                    ...(size ? [valueText(scatterSize(datum.row, size))] : []),
                  ]),
                  ...(missingSeries ?? []).map((series) => [
                    ...(this.label && type === 'scatter' ? [missing] : []),
                    xText(category),
                    ...(hasSeries ? [series.label] : []),
                    missing,
                    ...(size ? [missing] : []),
                  ]),
                ];
              })
        : undefined);
    const Heading = `h${String([2, 3, 4, 5, 6].includes(this.headingLevel) ? this.headingLevel : 3)}`;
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
          ...(size
            ? [{ label: size, text: valueText(scatterSize(datum.row, size)), slot: undefined }]
            : []),
        ]),
        ...(extra ?? []).map((value) => ({ ...value, slot: undefined })),
        ...(type === 'bar' && this.stacked && values.length > 1
          ? [
              {
                label: this.totalLabel,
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
    const move = (event: MouseEvent) => {
      if (!plot || !this.svg) return -1;
      const mark = (event.target as Element | null)?.closest('[data-target]');
      if (mark && this.svg.contains(mark)) return Number(mark.getAttribute('data-target'));
      const rect = this.svg.getBoundingClientRect();
      return hitTest(
        plot.targets,
        event.clientX - rect.left,
        event.clientY - rect.top,
        type === 'line' || type === 'area',
      );
    };
    const keydown = (event: KeyboardEvent) => {
      if (!targets.length) return;
      if (event.target !== this.plot && event.target !== this.scroller) {
        if (list && active && event.key === 'Escape' && (event.target as Element).matches('a')) {
          event.stopPropagation();
          this.clear();
        }
        return;
      }
      const keyboardTarget = targets[this.keyboardIndex];
      if (event.key === 'Enter' && keyboardTarget) {
        event.preventDefault();
        const link = ranked?.[this.keyboardIndex]?.href
          ? this.plot?.querySelectorAll('li')[this.keyboardIndex]?.querySelector('a')
          : undefined;
        if (link) link.click();
        else this.select(keyboardTarget.values[0]);
        return;
      }
      const next = grid
        ? gridIndex(event.key, this.keyboardIndex, targets.length, grid.columns.length, rtl)
        : nextIndex(event.key, this.keyboardIndex, targets.length, rtl);
      if (next === undefined) return;
      event.preventDefault();
      if (next < 0) {
        if (active) event.stopPropagation();
        this.clear();
        return;
      }
      this.pointerIndex = -1;
      this.keyboardIndex = next;
      const target = targets[next];
      if (!target) return;
      this.reveal(target.point);
      this.announced = `${target.title}: ${details(target)
        .map(({ label, text }) => [label, text].filter(Boolean).join(' '))
        .join(', ')}`;
    };
    const scrollable = hasMarks && !ranked?.length && plotWidth > width;
    // Keep one plot Tab stop, on the element that scrolls when the SVG overflows.
    const scrollFocus = { tabindex: scrollable ? '0' : '-1' };
    return (
      <div part="card">
        <div class="chart-heading">
          <Heading id="heading" part="heading">
            {this.heading}
          </Heading>
          <p id="description" part="description">
            {this.description}
          </p>
        </div>
        <div class={{ body: true, donut: type === 'donut' }}>
          {matrixLegend.length > 0 && (
            <ul
              part="legend"
              aria-label={this.legendLabel}
              class={{ 'matrix-legend': true, scale: !tracker }}
            >
              {matrixLegend.map(({ label, color: ink, tone, mark }, index) => {
                const icon = tone && statusIcons[tone];
                return (
                  <li key={index} aria-hidden={label ? undefined : 'true'}>
                    {icon ? (
                      <ki-icon name={icon} size="sm" style={{ color: ink }} aria-hidden="true" />
                    ) : (
                      <span class="swatch" style={{ '--_series': ink }} aria-hidden="true" />
                    )}
                    <span
                      class={{ 'legend-mark': true, 'empty-mark': mark === '/' }}
                      aria-hidden="true"
                    >
                      {mark}
                    </span>
                    {label && <span>{label}</span>}
                  </li>
                );
              })}
            </ul>
          )}
          {legend.length > 0 && (
            <ul aria-label={this.legendLabel} part="legend">
              {legend.map(({ slot, label, value, line }) => (
                <li key={slot}>
                  <span
                    class={{ swatch: true, 'swatch-line': line }}
                    data-series={slot}
                    style={swatchStyle(slot)}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                  {value && <span class="legend-value">{value}</span>}
                </li>
              ))}
            </ul>
          )}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The chart group has one focus stop, with keyboard equivalents for pointer inspection and selection. */}
          <div
            part="plot"
            ref={(element) => {
              this.plot = element;
            }}
            role="group"
            aria-labelledby="heading"
            aria-describedby={hasMarks && !scrollable ? 'description instructions' : 'description'}
            aria-roledescription={this.chartRoleLabel}
            {...(hasMarks && !scrollable ? { tabIndex: 0 } : {})}
            onKeyDown={keydown}
            onPointerMove={(event) => {
              if (list || this.tooltip?.contains(event.target as Node)) return;
              const target = move(event);
              if (target >= 0 || grid) this.pointerIndex = target;
            }}
            onPointerLeave={() => {
              this.pointerIndex = -1;
            }}
            onBlur={this.clearKeyboard}
            onClick={(event) => {
              if (this.tooltip?.contains(event.target as Node)) return;
              if (list) {
                const index = Number((event.target as Element).closest('li')?.dataset.rank);
                const row = ranked?.[index];
                if (!row?.href) this.select(row?.values[0]);
              } else {
                this.select(plot?.targets[move(event)]?.values[0]);
              }
            }}
          >
            {grid && (
              <span
                class="target-probe"
                aria-hidden="true"
                ref={(element) => {
                  this.targetProbe = element;
                }}
              />
            )}
            {tracker && grid && grid.summaries.size > 0 && (
              <ul class="sr">
                {[...grid.summaries].map(([row, summary], index) => (
                  <li key={index}>{`${yText(row)}: ${summary}`}</li>
                ))}
              </ul>
            )}
            {ranked?.length ? (
              // Safari drops list semantics when list-style is none.
              // eslint-disable-next-line jsx-a11y/no-redundant-roles -- Preserve VoiceOver list navigation.
              <ol class="ranking" role="list">
                {ranked.map(({ category, values, start, size, href }, index) => {
                  const value = values[0]?.value;
                  return (
                    <li
                      key={index}
                      data-rank={String(index)}
                      class={{
                        'ranked-row': true,
                        active: index === activeIndex,
                        highlighted: String(category) === this.highlight,
                      }}
                      onPointerEnter={() => {
                        this.pointerIndex = index;
                      }}
                    >
                      {href ? (
                        <a
                          href={href}
                          onFocus={() => {
                            this.keyboardIndex = index;
                          }}
                          onBlur={this.clearKeyboard}
                        >
                          {xText(category)}
                        </a>
                      ) : (
                        <span class="ranked-label">{xText(category)}</span>
                      )}
                      <span class="ranked-value">{valueText(value)}</span>
                      <span class="ranked-track" aria-hidden="true">
                        <span
                          class="ranked-fill"
                          style={{
                            insetInlineStart: `${String(start)}%`,
                            inlineSize: `${String(size)}%`,
                          }}
                        />
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : hasMarks ? (
              <div
                class={{ scroller: true, overflowing: scrollable }}
                {...scrollFocus}
                aria-describedby={scrollable ? 'description instructions' : undefined}
                onBlur={this.clearKeyboard}
                ref={(element) => {
                  this.scroller = element;
                }}
                onScroll={() => {
                  this.positionTooltip();
                }}
              >
                <svg
                  ref={(element) => {
                    this.svg = element as SVGSVGElement | undefined;
                  }}
                  viewBox={`0 0 ${String(plotWidth)} ${String(height)}`}
                  style={{
                    blockSize: `${String(height)}px`,
                    ...(plotWidth > width ? { inlineSize: `${String(plotWidth)}px` } : {}),
                  }}
                  aria-hidden="true"
                  direction={rtl ? 'rtl' : 'ltr'}
                >
                  {(((type === 'bar' || type === 'combo') &&
                    fields.length > (type === 'combo' ? 2 : 1)) ||
                    (donut && donut.parts.length > 1)) && (
                    <defs>
                      {(donut ? donut.parts : fields).map(({ slot }) => {
                        const { angle, spacing } = seriesPattern(slot);
                        return (
                          <pattern
                            key={slot}
                            id={`hatch-${String(slot)}`}
                            patternUnits="userSpaceOnUse"
                            width={spacing}
                            height={spacing}
                            patternTransform={`rotate(${String(angle)})`}
                          >
                            <line class="hatch-line" x1="0" x2="0" y1="0" y2={spacing} />
                          </pattern>
                        );
                      })}
                    </defs>
                  )}
                  {paintSvg(plot?.grid)}
                  {paintSvg(plot?.marks)}
                  {paintSvg(plot?.crosshair)}
                </svg>
              </div>
            ) : (
              <p class="empty">{grid?.tooDense ? this.denseLabel : this.emptyLabel}</p>
            )}
            {active && (
              <div
                part="tooltip"
                aria-hidden="true"
                ref={(element) => {
                  this.tooltip = element;
                }}
              >
                <strong>{active.title}</strong>
                {details(active).map(({ label, text, slot }, index) => (
                  <div class="detail" key={index}>
                    {slot !== undefined && (
                      <span class="swatch" data-series={slot} style={swatchStyle(slot)} />
                    )}
                    {label && <span>{label}</span>}
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <span class="sr" id="instructions">
          {this.keyboardLabel}
        </span>
        <span class="sr" aria-live="polite" aria-atomic="true">
          {this.announced}
        </span>
        {hasRows && (
          <div class="disclosure">
            <button
              type="button"
              aria-expanded={String(this.tableOpen)}
              aria-controls="data"
              onClick={this.showTable}
            >
              {this.tableOpen ? this.hideDataLabel : this.viewDataLabel}
            </button>
            <div id="data" hidden={!this.tableOpen}>
              {this.tableOpen && (
                <table part="table">
                  <caption class="sr">{this.heading}</caption>
                  <thead>
                    <tr>
                      {columns.map((column, index) => (
                        <th key={index} scope="col">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows?.map((cells, index) => {
                      return (
                        <tr key={index}>
                          {cells.map((cell, cellIndex) =>
                            cellIndex === 0 ? (
                              <th key={cellIndex} scope="row">
                                {cell}
                              </th>
                            ) : (
                              <td key={cellIndex}>{cell}</td>
                            ),
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
}
