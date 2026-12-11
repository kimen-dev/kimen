# ki-sparkline

> Displays a small inline trend with a named endpoint.

## When to use

Add recent shape to a statistic, table cell or short piece of text.

## When not to use

When readers need exact values, selection or axes.

## Examples

# Sparkline examples

```html
<ki-stat label="Runs" value="18" delta="3">
  <ki-sparkline slot="chart" values="5,8,7,9,13,15,18" height="36"
    label="Runs, last seven days" area></ki-sparkline>
</ki-stat>
```

Set `width` for an inline cell or sentence. Omit it to fill the parent.
Assign a number array or use a comma-separated attribute. Use a label that
names the metric and period. The guarded catalog also requires a heading
and description so agents provide a subject and finding.

## Bars

Set `type="bar"` to draw one bar per value instead of a line.

```html
<ki-stat label="Net change" value="+4">
  <ki-sparkline slot="chart" type="bar" values="3,-2,5,-4,6,2,4" height="36"
    label="Net change, last seven days"
    description="Gains outweigh losses over the week"></ki-sparkline>
</ki-stat>
```

Bars rise from one shared zero baseline. Positive values extend above it and
negative values below it, all on one scale. A zero value draws no bar. The area
fill and the endpoint dot belong to the line form only. The name and the
description match the line form. Set `--ki-sparkline-bar-radius` and
`--ki-sparkline-bar-gap` to square the corners or change the spacing.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-sparkline`: the default, only the tokens ki-sparkline needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `area` (boolean, default false): Fill below the trend line. Defaults to false.
- `description` (string | undefined, required): Finding to announce with an agent-generated trend.
- `heading` (string | undefined, required): Subject of an agent-generated trend. Used as the name when label is omitted.
- `height` (number, default 28, minimum 1): Height in pixels. Defaults to 28.
- `label` (string | undefined): Name the trend and its period.
- `tone` ("neutral" | "primary", default 'primary'): Ink for the trend. Defaults to primary, the rust categorical mark.
- `type` ("bar" | "line" | undefined, default 'line'): Shape of the trend. Defaults to line. A bar draws one bar per value from a zero baseline: positive values rise above it, negative values fall below it.
- `values` (string, required): Finite observations, oldest first, as a number array or comma-separated attribute.
- `width` (number | undefined, minimum 1): Width in pixels. Omit to fill the available space.

## JavaScript properties

None.

## Slots

None.

## Parts

- `image`: Graphic containing the trend, drawn as a line or as bars.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-sparkline-area-opacity`: Area fill opacity. Default: `var(--ki-data-graphic-area-opacity)`.
- `--ki-sparkline-bar-gap`: Space between bars in the bar form. Default: `var(--ki-space-xxs)`.
- `--ki-sparkline-bar-radius`: Bar corners in the bar form. Default: `var(--ki-radius-component-xxs)`.
- `--ki-sparkline-line-width`: Trend stroke width. Default: `var(--ki-data-graphic-sparkline-stroke)`.
- `--ki-sparkline-neutral-ink`: Neutral trend ink. Default: `var(--ki-chart-neutral)`.
- `--ki-sparkline-primary-ink`: Primary trend ink. Default: `var(--ki-chart-1)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
