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
- `values` (string, required): Finite observations, oldest first, as a number array or comma-separated attribute.
- `width` (number | undefined, minimum 1): Width in pixels. Omit to fill the available space.

## JavaScript properties

None.

## Slots

None.

## Parts

- `image`: SVG containing the trend.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-sparkline-area-opacity`: Area fill opacity. Default: `var(--ki-data-graphic-area-opacity)`.
- `--ki-sparkline-line-width`: Trend stroke width. Default: `var(--ki-data-graphic-sparkline-stroke)`.
- `--ki-sparkline-neutral-ink`: Neutral trend ink. Default: `var(--ki-chart-neutral)`.
- `--ki-sparkline-primary-ink`: Primary trend ink. Default: `var(--ki-chart-1)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
