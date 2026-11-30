import { Component, Element, Event, Prop, State, Watch, h, type EventEmitter } from '@stencil/core';
import { resolveOverlayPosition } from '../../utils/anchored-overlay-position';
import { formatLocale } from '../../utils/format-locale';
import { drawArea } from './chart-area';
import { drawBar } from './chart-bar';
import { chartColor, prepareData, type Datum } from './chart-data';
import { donutParts, drawDonut } from './chart-donut';
import { channelFormatter } from './chart-format';
import { hitTest, type PlotContext } from './chart-layout';
import { drawTrend } from './chart-line';
import { nextIndex, type Point } from './chart-math';
import { drawScatter } from './chart-scatter';
import type {
  ChartChannel,
  ChartData,
  ChartDatum,
  ChartField,
  ChartOrientation,
  ChartSourceResolver,
  ChartSpec,
  ChartType,
  ChartValue,
} from './chart-types';

/** Complete input for a chart, discriminated by plot type. */
export type KiChartSpec = ChartSpec;

type PreparedData = ReturnType<typeof prepareData>;

/**
 * Displays data in a responsive SVG with keyboard inspection and a data table.
 *
 * @whenToUse Compare categories, show a trend, relate two measures or show parts of a whole.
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
   * @catalogRequired
   * @catalogStructured chart-data
   */
  @Prop({ attribute: null }) data?: ChartData;

  /** Category, time or numeric position channel.
   * @catalogRequired
   * @catalogStructured chart-channel
   */
  @Prop({ attribute: null }) x?: ChartChannel;

  /** Measure channel. Use the same unit across every series.
   * @catalogRequired
   * @catalogStructured chart-measure
   */
  @Prop({ attribute: null }) y?: ChartChannel;

  /** Field that identifies the series. Omit for a single series.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) color?: ChartField;

  /** Scatter field for dot area. Omit for fixed-size dots.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) size?: ChartField;

  /** Scatter field for the item name in the tooltip and table.
   * @catalogStructured chart-field
   */
  @Prop({ attribute: null }) label?: ChartField;

  /** Trusted host callback for named data. Replace the callback or data to refresh the dataset. */
  @Prop({ attribute: null }) resolveSource?: ChartSourceResolver;

  /** Stack bar segments within a category. Defaults to false. */
  @Prop() stacked = false;

  /** Bar category to emphasize in a single series. */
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

  /** Donut share column label. Defaults to Share. */
  @Prop() shareLabel = 'Share';

  /** Combined stack value label. Defaults to Total. */
  @Prop() totalLabel = 'Total';

  /** Picks a datum using the mouse or Enter. */
  @Event({ eventName: 'ki-select' }) kiSelect!: EventEmitter<{ datum: ChartDatum }>;

  @State() private width = 0;
  @State() private active = -1;
  @State() private announced = '';
  @State() private tableOpen = false;
  @State() private model: PreparedData | undefined;

  private palette = new Map<ChartValue, number>();
  private plot: HTMLDivElement | undefined;
  private observer?: ResizeObserver;
  private observed: HTMLDivElement | undefined;
  private tooltip: HTMLDivElement | undefined;
  private tooltipPoint: Point | undefined;

  componentWillLoad() {
    this.updateData();
  }

  componentDidRender() {
    if (this.plot !== this.observed) {
      this.observer?.disconnect();
      this.observed = this.plot;
      if (this.plot) {
        this.observer = new ResizeObserver(([entry]) => {
          if (entry) this.width = Math.floor(entry.contentRect.width);
        });
        this.observer.observe(this.plot);
      }
    }
    const { tooltip, plot, tooltipPoint } = this;
    if (!tooltip || !plot || !tooltipPoint) return;
    const [left, top] = tooltipPoint;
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

  @Watch('data')
  @Watch('x')
  @Watch('y')
  @Watch('resolveSource')
  @Watch('otherLabel')
  private updateData() {
    this.active = -1;
    this.announced = '';
    if (!this.data || !this.x || this.y?.type !== 'quantitative') {
      this.model = undefined;
      return;
    }
    const rows =
      this.data.rows ?? (this.data.source ? this.resolveSource?.(this.data.source) : undefined);
    this.model = Array.isArray(rows)
      ? prepareData(rows, this.type, this.x, this.y, this.color, this.palette, this.otherLabel)
      : undefined;
  }

  private showTable = () => {
    this.tableOpen = !this.tableOpen;
  };

  private clear = () => {
    this.active = -1;
    this.announced = '';
  };

  private select(datum: Datum | undefined) {
    if (datum) this.kiSelect.emit({ datum: datum.row });
  }

  render() {
    const { type, model, x, y } = this;
    const rtl = this.host.matches(':dir(rtl)');
    const locale = formatLocale(this.host);
    const xText = this.x ? channelFormatter(this.x, locale) : String;
    const yText = this.y ? channelFormatter(this.y, locale) : String;
    const share = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
    const continuous = this.x?.type === 'quantitative' || this.x?.type === 'temporal';
    const parts =
      type === 'donut' && model && x && y ? donutParts(model.bands, this.otherLabel, x, y) : [];
    const total = parts.reduce((sum, part) => sum + part.value, 0);
    const width = Math.max(1, this.width);
    const height =
      type === 'donut'
        ? 168
        : type === 'scatter'
          ? 210
          : type === 'bar' && this.orientation === 'horizontal'
            ? Math.max(200, 39 + (model?.bands.length ?? 0) * 28)
            : 200;
    const context: PlotContext | undefined =
      model?.bands.length && this.width && x && y
        ? {
            ...model,
            width,
            height,
            rtl,
            xText,
            yText,
            xTick: channelFormatter(x, locale, true),
            yTick: channelFormatter(y, locale, true),
          }
        : undefined;
    const plot = context && x && y && this.draw(context, parts, total, continuous, x, y);
    const active = plot?.targets[this.active];
    this.tooltipPoint = active?.point;
    const fields = model?.series ?? [];
    const columns = [
      ...(this.label && type === 'scatter' ? [this.label.field] : []),
      this.x?.title ?? this.x?.field,
      ...(this.color && type !== 'donut' ? [this.color.field] : []),
      this.y?.title ?? this.y?.field,
      ...(type === 'donut' ? [this.shareLabel] : []),
    ];
    const dataRows =
      type === 'donut' ? parts : (model?.bands.flatMap(({ values }) => values) ?? []);
    const legend =
      type === 'donut' && parts.length > 0
        ? parts.map((datum) => ({
            ...datum.series,
            value: `${yText(datum.value)} · ${share.format(datum.value / total)}`,
          }))
        : fields.length > 1
          ? fields.map((item) => ({ ...item, value: undefined }))
          : [];
    const Heading = `h${String([2, 3, 4, 5, 6].includes(this.headingLevel) ? this.headingLevel : 3)}`;
    const details = (values: Datum[]) => [
      ...values.flatMap((datum) => [
        ...(type === 'scatter'
          ? [{ label: columns[this.label ? 1 : 0], text: xText(datum.category), slot: undefined }]
          : []),
        {
          label: type === 'scatter' ? (y?.title ?? y?.field) : datum.series.label,
          text:
            type === 'donut'
              ? `${yText(datum.value)} · ${share.format(datum.value / total)}`
              : yText(datum.value),
          slot: fields.length > 1 ? datum.series.slot : undefined,
        },
      ]),
      ...(type === 'bar' && this.stacked && values.length > 1
        ? [
            {
              label: this.totalLabel,
              text: yText(values.reduce((sum, datum) => sum + datum.value, 0)),
              slot: undefined,
            },
          ]
        : []),
    ];
    const move = (event: MouseEvent) => {
      if (!plot || !this.plot) return -1;
      const rect = this.plot.getBoundingClientRect();
      return hitTest(
        plot.targets,
        event.clientX - rect.left,
        event.clientY - rect.top,
        type === 'line' || type === 'area',
      );
    };
    const keydown = (event: KeyboardEvent) => {
      if (!plot) return;
      if (event.key === 'Enter' && active) {
        event.preventDefault();
        this.select(active.values[0]);
        return;
      }
      const next = nextIndex(event.key, this.active, plot.targets.length, rtl);
      if (next === undefined) return;
      event.preventDefault();
      if (next < 0) {
        if (active) event.stopPropagation();
        this.clear();
        return;
      }
      this.active = next;
      const target = plot.targets[next];
      if (!target) return;
      this.announced = `${target.title}: ${details(target.values)
        .map(({ label, text }) => [label, text].filter(Boolean).join(' '))
        .join(', ')}`;
    };
    return (
      <div part="card">
        <header>
          <Heading id="heading" part="heading">
            {this.heading}
          </Heading>
          <p id="description" part="description">
            {this.description}
          </p>
        </header>
        <div class={{ body: true, donut: type === 'donut' }}>
          {legend.length > 0 && (
            <ul aria-label={this.legendLabel} part="legend">
              {legend.map(({ slot, label, value }) => (
                <li key={slot}>
                  <span
                    class="swatch"
                    style={{ '--_series': chartColor(slot) }}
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
            aria-describedby={dataRows.length ? 'description instructions' : 'description'}
            aria-roledescription={this.chartRoleLabel}
            {...(dataRows.length ? { tabIndex: 0 } : {})}
            onKeyDown={keydown}
            onPointerMove={(event) => {
              this.active = move(event);
            }}
            onPointerLeave={this.clear}
            onBlur={this.clear}
            onClick={(event) => {
              this.select(plot?.targets[move(event)]?.values[0]);
            }}
          >
            {dataRows.length > 0 ? (
              <svg
                viewBox={`0 0 ${String(width)} ${String(height)}`}
                style={{ blockSize: `${String(height)}px` }}
                aria-hidden="true"
                direction={rtl ? 'rtl' : 'ltr'}
              >
                {type === 'bar' && this.stacked && (
                  <defs>
                    {fields.map(({ slot }) => (
                      <pattern
                        key={slot}
                        id={`hatch-${String(slot)}`}
                        patternUnits="userSpaceOnUse"
                        width={4 + (slot % 3) * 2}
                        height="6"
                        patternTransform={`rotate(${String(slot % 2 ? 45 : 135)})`}
                      >
                        <line class="hatch-line" x1="0" x2="0" y1="0" y2="6" />
                      </pattern>
                    ))}
                  </defs>
                )}
                {plot?.grid}
                {plot?.marks}
                {plot?.crosshair}
              </svg>
            ) : (
              <p class="empty">{this.emptyLabel}</p>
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
                {details(active.values).map(({ label, text, slot }, index) => (
                  <div class="detail" key={index}>
                    {slot !== undefined && (
                      <span class="swatch" style={{ '--_series': chartColor(slot) }} />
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
        {dataRows.length > 0 && (
          <div class="disclosure">
            <ki-button
              type="button"
              variant="quaternary"
              size="xs"
              aria-expanded={String(this.tableOpen)}
              aria-controls="data"
              onClick={this.showTable}
            >
              {this.tableOpen ? this.hideDataLabel : this.viewDataLabel}
            </ki-button>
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
                    {dataRows.map((datum, index) => {
                      const cells = [
                        ...(this.label && type === 'scatter'
                          ? [
                              Object.hasOwn(datum.row, this.label.field)
                                ? String(datum.row[this.label.field])
                                : '',
                            ]
                          : []),
                        xText(datum.category),
                        ...(this.color && type !== 'donut' ? [datum.series.label] : []),
                        yText(datum.value),
                        ...(type === 'donut' ? [share.format(datum.value / total)] : []),
                      ];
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

  private draw(
    context: PlotContext,
    parts: ReturnType<typeof donutParts>,
    total: number,
    continuous: boolean,
    x: ChartChannel,
    y: ChartChannel,
  ) {
    const { type, active } = this;
    switch (type) {
      case 'bar':
        return {
          ...drawBar(
            context,
            active,
            this.orientation === 'horizontal',
            this.stacked,
            this.highlight,
          ),
          crosshair: undefined,
        };
      case 'line':
        return drawTrend(context, active, continuous, y.zero !== false, false);
      case 'area':
        return drawArea(context, active, continuous);
      case 'scatter':
        return x.type === 'quantitative'
          ? {
              ...drawScatter(
                context,
                active,
                y.zero !== false,
                x.title ?? x.field,
                y.title ?? y.field,
                this.size?.field,
                this.label?.field,
              ),
              crosshair: undefined,
            }
          : undefined;
      case 'donut':
        return Number.isFinite(total) && total > 0
          ? { ...drawDonut(context, parts, active, total), grid: undefined, crosshair: undefined }
          : undefined;
    }
  }
}
