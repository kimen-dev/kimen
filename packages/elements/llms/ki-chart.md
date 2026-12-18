# ki-chart

> Displays data in a responsive SVG with keyboard inspection and a data table.

## When to use

Compare categories, trends, relationships, distributions, scores or flows.

## When not to use

For a single statistic or measures requiring different y scales.

## Examples

# Chart examples

Use a bar to compare categories, a line for change over time, an area for one
series whose volume matters, scatter to relate two measures and a donut for
parts of one total. Give the chart a heading and state the finding in the
description.

```html
<ki-chart id="runs" type="bar" heading="Agent runs per day"
  description="Thursday had the most runs." highlight="Thu"></ki-chart>
<script type="module">
  const chart = document.querySelector('#runs');
  chart.data = { rows: [{ day: 'Wed', runs: 1580 }, { day: 'Thu', runs: 2104 }] };
  chart.x = { field: 'day', type: 'ordinal' };
  chart.y = { field: 'runs', type: 'quantitative' };
  chart.addEventListener('ki-select', ({ detail }) => console.log(detail.datum));
</script>
```

With a trusted host dataset, set `chart.data = { source: 'daily-runs' }` and
assign `chart.resolveSource = (name) => datasets.get(name)`. The callback
returns rows synchronously. Replace the callback or the data to refresh.

For groups, provide `color: { field: 'team' }`. Use `stacked` for totals and
`orientation="horizontal"` for long category labels. Set `y.aggregate` to
`sum`, `mean`, `count`, `min` or `max` to combine rows by x and series. In
scatter, an aggregate on quantitative x combines x values for the same y
and series. Supply `y.zero = false` for a tighter line or scatter scale.

Scatter expects two quantitative channels. It supports a `size` field for
dot area and a `label` field for the item name. Use up to three series.
Donut expects a category and a positive measure. Values beyond five parts
are combined with the localized Other category. Set `center-label` to
caption the computed total. The legend shows each slice's value and share.

Use the document language to localize numbers and dates. Channels accept a
closed subset of the options from `ki-format-number` and `ki-format-date`.
Use `title` in a channel to set its visible label. Read exact values with
View data. Arrow keys, Home and End inspect the plot, Escape dismisses the
tooltip, and Enter activates the current datum. When a band spans several
series, activation returns its first series and inspection shows every value
in the band.

Gold, the fifth categorical color, measures 2.8:1 against white and 2.51:1 on the Material 3 light card. Every value
is available in the table.

Strict tool schemas use JSON text for inline rows. Named sources and channel
objects retain their declared fields. Normalize null option placeholders
before validating a strict emission.

For a heatmap, use a categorical row channel and a quantitative color
channel. Include zero as a measured value and omit data for empty cells.

```js
Object.assign(chart, {
  type: 'heatmap',
  x: { field: 'day', type: 'ordinal' },
  y: { field: 'team', type: 'nominal' },
  color: { field: 'runs', type: 'quantitative' },
  data: { rows: [
    { day: 'Wed', team: 'API', runs: 0 },
    { day: 'Thu', team: 'API', runs: 12 },
    { day: 'Thu', team: 'Search', runs: 8 },
  ] },
});
```

For a tracker, use the same row and column channels with
`color: { field: 'state' }`. Declare `statuses`, for example
`{ up: { label: 'Operational', tone: 'success' } }`. A row can
also carry a short summary selected by the `summary` field.

For a bar list, use a category in `x` and a quantity in `y`. Add
`hrefField: { field: 'url' }` to turn destinations in the dataset into
links. In catalog specs use `'href-field'`. The host's URL policy
applies to each destination.

## Advanced plots

Each plot has its own set of channels and options. Assign structured values
as element properties or pass them in the guarded catalog props.

| Type | Input and options |
| --- | --- |
| `funnel` | Ordinal or nominal x stages and nonnegative quantitative y amounts. The first occurrence orders the stages. `highlight` emphasizes a stage. View data includes the share of the first stage, conversion from the previous stage and drop-off. |
| `histogram` | Raw quantitative x measurements. Set `bins` (1–100, default 10) or `bin-width`. A fixed `domain` is an increasing pair of endpoints. Each interval includes its lower bound and the last includes its upper bound. Up to eight `markers` annotate reference values and appear in View data. |
| `combo` | Category x, quantitative y and `line: { field, label }`. Both marks inherit the y unit and use the same zero-based scale. A missing line value leaves a gap. Repeated observations of the line field in a category are averaged. |
| `radar` | Category x names scores and `color.field` identifies two or three items. Supply five to eight complete quantitative y scores per item and list each score name once in `axes`, in display order. The range is zero to `max`, which defaults to 100. |
| `sankey` | Up to 64 `nodes` with `id`, `label` and integer `column`, and up to 200 positive `links` with `source`, `target` and `value`. Links flow to later columns. `highlight` names a node by ID or label. The keyboard reaches both nodes and links. |

```js
Object.assign(chart, {
  type: 'histogram',
  heading: 'Response times',
  description: 'Half of the responses took between 20 and 30 milliseconds.',
  data: { rows: [0, 10, 20, 30].map((ms) => ({ ms })) },
  x: { field: 'ms', type: 'quantitative' },
  binWidth: 10,
  domain: [0, 30],
  markers: [{ label: 'Median', value: 15 }],
});
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-chart`: the default, only the tokens ki-chart needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `bin-width` (number | undefined): Positive histogram interval width. Takes precedence over bins.
- `bins` (number | undefined): Histogram bin count when bin-width is omitted. Defaults to 10.
- `center-label` (string | undefined): Optional caption underneath the donut total.
- `chart-role-label` (string, default 'chart'): Accessible description of the group role. Defaults to chart.
- `compact` (boolean | undefined, default false): Compact page presentation with reduced plot height, filled rankings and end-aligned disclosure.
- `conversion-label` (string, default 'Continue'): Funnel conversion label.
- `count-label` (string, default 'Count'): Histogram count column label.
- `dense-label` (string, default 'This chart has too many cells to plot. Open View data to read the values.'): Message for a matrix too large to plot.
- `description` (string, required): Finding the chart communicates.
- `drop-off-label` (string, default 'Drop-off'): Funnel drop-off label.
- `empty-label` (string, default 'No data to display'): Message when no rows can be plotted. Defaults to No data to display.
- `heading` (string, required): Name of the chart.
- `heading-level` (number, default 3): Heading level in the surrounding document. Defaults to 3.
- `hide-data-label` (string, default 'Hide data'): Open data action label. Defaults to Hide data.
- `high-label` (string | undefined): Heatmap scale caption at the highest value. Defaults to the formatted maximum.
- `highlight` (string | undefined): Bar, ranked or funnel category to emphasize, or Sankey node ID or name.
- `keyboard-label` (string, default 'Use the arrow keys to inspect values. Press Enter to select a value.'): Screen reader instructions for value inspection.
- `legend-label` (string, default 'Legend'): Accessible name of the legend. Defaults to Legend.
- `low-label` (string | undefined): Heatmap scale caption at the lowest value. Defaults to the formatted minimum.
- `max` (number | undefined): Positive upper endpoint of the radar scale. Defaults to 100.
- `missing-value-label` (string, default '—'): Fallback for missing or unrepresentable values. Defaults to an em dash.
- `no-data-label` (string, default 'No data'): Words for an unreported matrix coordinate. Defaults to No data.
- `orientation` ("horizontal" | "vertical", default 'vertical'): Bar direction. Use horizontal for long category labels. Defaults to vertical.
- `other-label` (string, default 'Other'): Label for combined categories. Defaults to Other.
- `range-label` (string, default 'Range'): Histogram range column label.
- `reference-label` (string, default 'Reference value'): Histogram reference measurement column label.
- `share-label` (string, default 'Share'): Share label for donut, funnel and Sankey. Defaults to Share.
- `source-label` (string, default 'Source'): Sankey source column label.
- `stacked` (boolean, default false): Stack bar segments within a category. Defaults to false.
- `target-label` (string, default 'Target'): Sankey destination column label.
- `total-label` (string, default 'Total'): Combined stack value label. Defaults to Total.
- `type` ("area" | "bar" | "bar-list" | "combo" | "donut" | "funnel" | "heatmap" | "histogram" | "line" | "radar" | "sankey" | "scatter" | "tracker", required): Plot form.
- `value-label` (string, default 'Value'): Sankey flow volume column label.
- `view-data-label` (string, default 'View data'): Disclosed data action label. Defaults to View data.

## JavaScript properties

- `allowedUrlOrigins` (readonly string[]): Trusted host origin allowlist for destinations in resolved rankings. Omit for scheme-only policy.
- `axes` (readonly string[]): Ordered radar score names. List each of the five to eight x categories once.
- `color` (ChartField | MeasureChannel): Series or tracker status field, or quantitative heatmap measure.
- `data` (ChartData): Inline rows or the name of a dataset supplied by the host.
- `domain` (ChartDomain): Fixed, increasing histogram endpoints. Values outside are excluded.
- `hrefField` (ChartField): Bar-list field containing optional HTTP(S) or relative destinations.
- `label` (ChartField): Scatter field for the item name in the tooltip and table.
- `line` (ChartLine): Combo overlay field and label. It inherits the bar measure’s unit and format.
- `links` (readonly ChartSankeyLink[]): Positive Sankey flows between IDs in increasing column order.
- `markers` (readonly ChartMarker[]): Histogram reference values with short labels.
- `nodes` (readonly ChartSankeyNode[]): Sankey nodes with unique IDs, names and zero-based columns.
- `resolveSource` (ChartSourceResolver): Trusted host callback for named data. Replace the callback or data to refresh the dataset.
- `size` (ChartField): Scatter field for dot area. Omit for fixed-size dots.
- `statuses` (ChartStatuses): Record of tracker statuses keyed by data value, each with a label and tone.
- `summary` (ChartField): Tracker field containing a short summary for each row.
- `x` (ChartChannel): Category, time or numeric position channel.
- `y` (ChartChannel): Measure channel, or row category for a heatmap or tracker.

## Slots

None.

## Parts

- `card`: Chart surface and outline.
- `description`: Finding described by the chart author.
- `heading`: Chart title.
- `legend`: Series or donut legend.
- `plot`: Focusable plot surface.
- `table`: Accessible table of chart values.
- `tooltip`: Popup with the active values.

## Events

- `ki-select` (CustomEvent<{
    datum: ChartDatum;
    category: Exclude<ChartValue, null>;
    series: Exclude<ChartValue, null>;
    value: number;
  }>): Picks a datum using the mouse or Enter, with its scalar category, series and value.

## Methods

None.

## CSS custom properties

- `--ki-button-border-width`: Border width (1px when enabled), drawn inside the padding so the label stays in place. Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-button-font-family`: font family used by the button component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-label-padding-inline`: 4px inline padding within the label. The layout compensates for it to preserve the configured icon gap. Default: `var(--ki-space-xs)`.
- `--ki-button-padding-block`: Block inset from the outer edge to the content (4px), including the border. Default: `var(--ki-space-xs)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-active-fg`: Ink of a pressed quaternary neutral button. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-hover-fg`: Neutral quaternary button text color on hover. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-border`: Border color of the quaternary neutral button at rest. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-primary-med-em)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-line-height`: dimension used by the button component for xs line height (caption_2 16px, the same height as caption_1). Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-button-xs-min-target`: dimension used by the button component for xs min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-padding-inline`: Border-inclusive inline inset at xs (6px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-sm)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-chart-1`: Rust series. Default: `var(--ki-color-chart-1)`.
- `--ki-chart-area-opacity`: Area fill opacity. Default: `var(--ki-data-graphic-area-opacity)`.
- `--ki-chart-axis`: Baseline ink. Default: `var(--ki-outline-med-em)`.
- `--ki-chart-bg`: Chart surface. Default: `var(--ki-card-bg)`.
- `--ki-chart-border-color`: Chart hairline. Default: `var(--ki-outline-low-em)`.
- `--ki-chart-border-width`: Chart edge width. Default: `var(--ki-data-graphic-hairline)`.
- `--ki-chart-description-gap`: Chart description gap. Default: `var(--ki-space-xxs)`.
- `--ki-chart-dot-size`: Scatter mark size. Default: `var(--ki-data-graphic-dot)`.
- `--ki-chart-fg`: Chart heading ink. Default: `var(--ki-card-fg)`.
- `--ki-chart-gap`: Chart gap. Default: `var(--ki-space-md)`.
- `--ki-chart-grid`: Grid ink. Default: `var(--ki-outline-low-em)`.
- `--ki-chart-label`: Label ink. Default: `var(--ki-text-med-em)`.
- `--ki-chart-label-gap`: Chart label gap. Default: `var(--ki-space-sm)`.
- `--ki-chart-line-width`: Line and ring width. Default: `var(--ki-data-graphic-stroke)`.
- `--ki-chart-neutral`: Neutral chart marks and combined categories. Default: `var(--ki-color-chart-neutral)`.
- `--ki-chart-padding`: Card inset. Default: `var(--ki-space-5xl)`.
- `--ki-chart-radius`: Chart corner. Default: `var(--ki-radius-component-xl)`.
- `--ki-chart-ranked-fill-radius`: Corner radius of a compact ranked fill. Default: `var(--ki-radius-component-sm)`.
- `--ki-chart-ranked-radius`: Ranked row corner. Default: `var(--ki-button-sm-radius)`.
- `--ki-chart-ranked-row-size`: Ranked row height. Default: `var(--ki-button-sm-height)`.
- `--ki-chart-section-gap`: Chart section gap. Default: `var(--ki-space-xl)`.
- `--ki-chart-swatch-radius`: Swatch corner. Default: `var(--ki-data-graphic-swatch-radius)`.
- `--ki-chart-swatch-size`: Legend swatch size. Default: `var(--ki-data-graphic-dot)`.
- `--ki-chart-tooltip-width`: Tooltip width. Default: `var(--ki-tooltip-max-inline-size)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-elevation-e3`: Elevation e3 shadow for floating surfaces such as menus. Default: onmars `0 2px 6px 0 light-dark(rgba(24,22,19,0.05),rgba(0,0,0,0.4)),0 12px 28px 0 light-dark(rgba(24,22,19,0.09),transparent),0 10px 24px 0 light-dark(transparent,rgba(0,0,0,0.45))`, material3 `0px 1px 3px 0px rgba(0,0,0,0.3),0px 4px 8px 3px rgba(0,0,0,0.15)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-link-fg`: Accent ink for primary links. Default: `var(--ki-text-primary-high-em)`.
- `--ki-link-underline-thickness-hover`: Underline thickness under a hover-capable pointer. Default: `var(--ki-typography-underline-thickness-hover)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-surface-tooltip-inverse`: Opaque background for an inverse tooltip. Pair with ki.text.tooltip-inverse. Default: onmars `light-dark(var(--ki-color-gray-900),var(--ki-color-gray-100))`, material3 `var(--ki-color-gray-900)`.
- `--ki-table-bg`: Table frame and caption surface. Default: `var(--ki-surface-s0)`.
- `--ki-table-border`: Frame and row dividers. Default: `var(--ki-outline-low-em)`.
- `--ki-table-border-width`: Frame and row divider stroke. Default: `var(--ki-layout-rule-width)`.
- `--ki-table-cell-padding-inline`: Horizontal space inside cells. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-table-fg`: Primary record and caption ink. Default: `var(--ki-text-high-em)`.
- `--ki-table-header-bg`: Column header surface, including when sticky. Default: `var(--ki-surface-s1)`.
- `--ki-table-header-fg`: Column header ink. Default: `var(--ki-text-supporting)`.
- `--ki-table-row-height-compact`: Compact data row height. Default: `var(--ki-layout-spacing-12xl)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-text-tooltip-inverse`: Content ink on the inverse tooltip surface. Default: onmars `light-dark(var(--ki-color-gray-50),var(--ki-color-gray-950))`, material3 `var(--ki-color-gray-50)`.
- `--ki-tooltip-font-size`: Font size (13px). Default: onmars `var(--ki-typography-size-caption-2)`, material3 `var(--ki-font-size-caption-2)`.
- `--ki-tooltip-line-height`: Line height (20px). Default: onmars `var(--ki-font-line-height-para)`, material3 `var(--ki-font-line-height-caption-2)`.
- `--ki-tooltip-padding-block`: Block padding (12px). Default: onmars `var(--ki-space-sm)`, material3 `var(--ki-space-xs)`.
- `--ki-tooltip-padding-inline`: Inline padding (12px). Default: onmars `var(--ki-space-lg)`, material3 `var(--ki-space-md)`.
- `--ki-tooltip-radius`: Radius (16px). Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-component-xs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-line-height-title-1`: semantic dimension for typography line height title 1. Default: `var(--ki-font-line-height-title-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-size-heading-1`: semantic dimension for typography size heading 1. Default: `var(--ki-font-size-heading-1)`.
- `--ki-typography-size-title-1`: semantic dimension for typography size title 1. Default: `var(--ki-font-size-title-1)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
