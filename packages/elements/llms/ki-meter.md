# ki-meter

> Displays a measured level within known limits.

## When to use

Show usage, quota, score or a measured level against a target.

## When not to use

For task advancement, use ki-progress. For a value without limits, use ki-stat.

## Examples

# Meter examples

```html
<ki-meter label="Storage" value="72" max="100" unit="GB"></ki-meter>

<ki-meter label="Response time" variant="bullet" value="380" max="800"
  target="450" bands="450,600" unit="ms"></ki-meter>

<ki-meter label="Eval score" variant="gauge" value="88" max="100"
  target="85" tone="success" status="Above target"></ki-meter>
```

Set thresholds as a property to update the status with the measurement.

```js
meter.thresholds = [
  { at: 90, tone: 'warning', status: 'Near the monthly limit' },
  { at: 100, tone: 'danger', status: 'Limit reached' },
];
```

The catalog accepts the same closed threshold records and requires the label
and value. Use `target-label` to localize the target caption.

## Flat bars

The bar keeps round ends and a hairline outline by default. For a flat track
with square or lightly rounded ends, set the component tokens on the meter or
an ancestor.

```css
ki-meter {
  --ki-meter-track-radius: 2px;
  --ki-meter-indicator-radius: 2px;
  --ki-meter-track-edge-width: 0px;
  --ki-meter-track-size: 6px;
  --ki-meter-track-color: var(--ki-surface-s3);
}
```

`--ki-meter-track-radius` and `--ki-meter-indicator-radius` default to the
shared linear progress radius. `--ki-meter-track-edge-width` defaults to the
data hairline. Zero removes the outline. Keep the track against its
background at three to one.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-meter`: the default, only the tokens ki-meter needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `bands` (string, default ''): Up to two distinct interior bullet band edges, separated by commas.
- `label` (string, required): Visible and accessible name of the measurement.
- `max` (number, default 100): Upper bound. Defaults to 100. An invalid range falls back to 0–100.
- `min` (number, default 0): Lower bound. Defaults to zero.
- `status` (string | undefined): Explicit state words. Overrides a computed threshold and displays with an icon.
- `target` (number | undefined): Reference value for a bullet or gauge, clamped to the range.
- `target-label` (string, default 'Target'): Caption for a bullet or gauge target. Defaults to Target.
- `tone` ("danger" | "primary" | "success" | "warning", default 'primary'): State tone for explicit status words. Defaults to primary.
- `unit` (string, default ''): Unit printed beside the current level and target.
- `value` (number, required, default 0): Current measurement, clamped to the range.
- `variant` ("bar" | "bullet" | "gauge", default 'bar'): Presentation of the measurement. Defaults to bar.

## JavaScript properties

- `thresholds` (readonly MeterThreshold[]): Inclusive lower thresholds with a tone and visible status words.

## Slots

None.

## Parts

- `band`: A neutral reference interval in bullet form.
- `indicator`: Filled portion showing the current level.
- `label`: Visible name of the measurement.
- `status`: State icon and words.
- `target`: Marker for a reference value.
- `track`: Full range of the measurement.
- `value`: Formatted measurement with its unit.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-data-graphic-hairline`: Data graphic hairline. Default: `var(--ki-chart-metric-hairline)`.
- `--ki-meter-bullet-radius`: Bullet corners. Default: `var(--ki-radius-component-xxs)`.
- `--ki-meter-bullet-size`: Bullet track thickness. Default: `var(--ki-space-xl)`.
- `--ki-meter-danger-color`: Danger fill. Default: `var(--ki-text-danger-high-em)`.
- `--ki-meter-gauge-size`: Gauge width unit. Default: `var(--ki-space-12xl)`.
- `--ki-meter-indicator-color`: Meter fill. Default: `var(--ki-chart-1)`.
- `--ki-meter-indicator-radius`: Fill corners in the bar form. Set a small value for a flat bar. Default: `var(--ki-progress-linear-radius)`.
- `--ki-meter-label-gap`: Meter row gap. Default: `var(--ki-space-sm)`.
- `--ki-meter-marker-inset`: Bullet marker inset. Default: `var(--ki-space-xxs)`.
- `--ki-meter-reading-gap`: Gap between label and reading. Default: `var(--ki-space-xl)`.
- `--ki-meter-status-gap`: Status icon gap. Default: `var(--ki-space-xs)`.
- `--ki-meter-success-color`: Success fill. Default: `var(--ki-text-success-high-em)`.
- `--ki-meter-target-color`: Reference marker. Default: `var(--ki-text-high-em)`.
- `--ki-meter-target-width`: Reference marker width. Default: `var(--ki-data-graphic-stroke)`.
- `--ki-meter-track-color`: Meter track. Default: `var(--ki-progress-track-color)`.
- `--ki-meter-track-edge-width`: Track outline width. Set zero for a track with no edge. Default: `var(--ki-data-graphic-hairline)`.
- `--ki-meter-track-radius`: Track corners. Set a small value for a flat bar. Default: `var(--ki-progress-linear-radius)`.
- `--ki-meter-track-size`: Bar thickness. Default: `var(--ki-space-md)`.
- `--ki-meter-warning-color`: Warning fill. Default: `var(--ki-text-warning-high-em)`.
- `--ki-progress-linear-radius`: dimension used by the progress component for linear radius. Default: `var(--ki-radius-round)`.
- `--ki-surface-s0`: semantic color for surface s0. Default: onmars `light-dark(var(--ki-color-white-100),var(--ki-color-dark-950))`, material3 `light-dark(#fef7ff,#141218)`.
- `--ki-surface-s2`: semantic color for surface s2. Default: onmars `light-dark(var(--ki-color-gray-100),var(--ki-color-dark-800))`, material3 `light-dark(#f3edf7,#211f26)`.
- `--ki-surface-s3`: semantic color for surface s3. Default: onmars `light-dark(var(--ki-color-gray-200),var(--ki-color-dark-700))`, material3 `light-dark(#ece6f0,#2b2930)`.
- `--ki-surface-s4`: semantic color for surface s4. Default: onmars `light-dark(var(--ki-color-gray-300),var(--ki-color-dark-600))`, material3 `light-dark(#e6e0e9,#36343b)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-text-success-high-em`: semantic color for text success high em. Default: `light-dark(var(--ki-color-success-700),var(--ki-color-success-300))`.
- `--ki-text-warning-high-em`: Darkened 600->800 in the light-scheme SOURCES (badge AA on the base-em tint; 010 D2 contingency, founder sign-off at merge). Reaches three of four contexts: onmars light, material3 light AND material3 dark — m3 defines no info/warning overrides, so its dark inherits these values by cascade; only onmars dark is pinned by the dark-mode file. Default: `light-dark(var(--ki-color-warning-800),var(--ki-color-warning-300))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-heading-1`: semantic dimension for typography line height heading 1. Default: `var(--ki-font-line-height-heading-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-size-heading-1`: semantic dimension for typography size heading 1. Default: `var(--ki-font-size-heading-1)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
