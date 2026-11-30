# ki-chart

> Displays data in a responsive SVG with keyboard inspection and a data table.

## When to use

Compare categories, show a trend, relate two measures or show parts of a whole.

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

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-chart`: the default, only the tokens ki-chart needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `center-label` (string | undefined): Optional caption underneath the donut total.
- `chart-role-label` (string, default 'chart'): Accessible description of the group role. Defaults to chart.
- `description` (string, required): Finding the chart communicates.
- `empty-label` (string, default 'No data to display'): Message when no rows can be plotted. Defaults to No data to display.
- `heading` (string, required): Name of the chart.
- `heading-level` (number, default 3): Heading level in the surrounding document. Defaults to 3.
- `hide-data-label` (string, default 'Hide data'): Open data action label. Defaults to Hide data.
- `highlight` (string | undefined): Bar category to emphasize in a single series.
- `keyboard-label` (string, default 'Use the arrow keys to inspect values. Press Enter to select a value.'): Screen reader instructions for value inspection.
- `legend-label` (string, default 'Legend'): Accessible name of the legend. Defaults to Legend.
- `orientation` ("horizontal" | "vertical", default 'vertical'): Bar direction. Use horizontal for long category labels. Defaults to vertical.
- `other-label` (string, default 'Other'): Label for combined categories. Defaults to Other.
- `share-label` (string, default 'Share'): Donut share column label. Defaults to Share.
- `stacked` (boolean, default false): Stack bar segments within a category. Defaults to false.
- `total-label` (string, default 'Total'): Combined stack value label. Defaults to Total.
- `type` ("area" | "bar" | "donut" | "line" | "scatter", required): Plot form.
- `view-data-label` (string, default 'View data'): Disclosed data action label. Defaults to View data.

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

- `ki-select` (CustomEvent<{ datum: ChartDatum }>): Picks a datum using the mouse or Enter.

## Methods

None.

## CSS custom properties

- `--ki-chart-area-opacity`: Area fill opacity. Default: `var(--ki-data-graphic-area-opacity)`.
- `--ki-chart-axis`: Baseline ink. Default: `var(--ki-outline-med-em)`.
- `--ki-chart-bg`: Chart surface. Default: `var(--ki-card-bg)`.
- `--ki-chart-border-color`: Chart hairline. Default: `var(--ki-outline-low-em)`.
- `--ki-chart-border-width`: Chart edge width. Default: `var(--ki-data-graphic-hairline)`.
- `--ki-chart-description-gap`: Chart description gap. Default: `var(--ki-space-xxs)`.
- `--ki-chart-dim-opacity`: Inactive mark opacity. Default: `var(--ki-data-graphic-dim-opacity)`.
- `--ki-chart-dot-size`: Scatter mark size. Default: `var(--ki-data-graphic-dot)`.
- `--ki-chart-fg`: Chart heading ink. Default: `var(--ki-card-fg)`.
- `--ki-chart-gap`: Chart gap. Default: `var(--ki-space-md)`.
- `--ki-chart-grid`: Grid ink. Default: `var(--ki-outline-low-em)`.
- `--ki-chart-label`: Label ink. Default: `var(--ki-text-med-em)`.
- `--ki-chart-label-gap`: Chart label gap. Default: `var(--ki-space-sm)`.
- `--ki-chart-line-width`: Line and ring width. Default: `var(--ki-data-graphic-stroke)`.
- `--ki-chart-padding`: Card inset. Default: `var(--ki-space-5xl)`.
- `--ki-chart-radius`: Chart corner. Default: `var(--ki-radius-component-xl)`.
- `--ki-chart-section-gap`: Chart section gap. Default: `var(--ki-space-xl)`.
- `--ki-chart-swatch-radius`: Swatch corner. Default: `var(--ki-data-graphic-swatch-radius)`.
- `--ki-chart-tooltip-width`: Tooltip width. Default: `var(--ki-tooltip-max-inline-size)`.
- `--ki-elevation-e3`: Elevation e3 shadow for floating surfaces such as menus. Default: onmars `0 2px 6px 0 light-dark(rgba(24,22,19,0.05),rgba(0,0,0,0.4)),0 12px 28px 0 light-dark(rgba(24,22,19,0.09),transparent),0 10px 24px 0 light-dark(transparent,rgba(0,0,0,0.45))`, material3 `0px 1px 3px 0px rgba(0,0,0,0.3),0px 4px 8px 3px rgba(0,0,0,0.15)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-surface-tooltip-inverse`: Opaque background for an inverse tooltip. Pair with ki.text.tooltip-inverse. Default: onmars `light-dark(var(--ki-color-gray-900),var(--ki-color-gray-100))`, material3 `var(--ki-color-gray-900)`.
- `--ki-table-bg`: Table frame and caption surface. Default: `var(--ki-surface-s0)`.
- `--ki-table-border`: Frame and row dividers. Default: `var(--ki-outline-low-em)`.
- `--ki-table-border-width`: Frame and row divider stroke. Default: `var(--ki-layout-rule-width)`.
- `--ki-table-cell-padding-inline`: Horizontal space inside cells. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-table-fg`: Primary record and caption ink. Default: `var(--ki-text-high-em)`.
- `--ki-table-header-bg`: Column header surface, including when sticky. Default: `var(--ki-surface-s1)`.
- `--ki-table-header-fg`: Column header ink. Default: `var(--ki-text-supporting)`.
- `--ki-table-row-height-compact`: Compact data row height. Default: `var(--ki-layout-spacing-12xl)`.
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
