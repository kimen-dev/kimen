# ki-progress

> A token-styled, non-interactive progress indicator for known or unknown duration work.

## When to use

communicate advancement of an ongoing task such as upload,
download, installation or multi-step processing. Use `value`/`max` when
the completed fraction is known; use `indeterminate` when work is ongoing
but its duration cannot be measured, including loading-indicator use cases.
Choose `linear` in page flows and lists, and `circular` in compact or
centered placements. Always set `label` to what is progressing.

## When not to use

static measurements within a known range such as disk
usage or scores (gauge/meter), step-by-step wizard navigation (stepper),
skeleton placeholders while content loads, or operations that finish in
under about one second.

## Examples

A determinate task; `label` names what is progressing (without it the progressbar exposes no accessible name) and `value` is clamped to `0..max` for both presentation and ARIA. Supply the current value in visible text alongside determinate progress, updating both together:

```html
<p>Uploading report.pdf (42%)</p>
<ki-progress label="Uploading report.pdf" value="42"></ki-progress>
```

When the total is not 100, set `max`; non-finite, zero or negative totals normalize to `100`:

```html
<p>Installing dependencies (3 of 8)</p>
<ki-progress label="Installing dependencies" value="3" max="8"></ki-progress>
```

Unknown-duration work sets `indeterminate` instead of a fabricated `value` (which is ignored while it is set); the motion is declared only when reduced motion is not requested:

```html
<ki-progress label="Contacting server" indeterminate></ki-progress>
```

`shape="circular"` fits compact or centered placements; unknown shape values render linear:

```html
<p>Export progress (80%)</p>
<ki-progress label="Export progress" shape="circular" value="80"></ki-progress>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-progress`: the default, only the tokens ki-progress needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `indeterminate` (boolean, default false): Unknown-duration mode. When set, no completed fraction or current value is exposed. Its motion is declared only when reduced motion is not requested. When to use: show ongoing work whose duration or total cannot be measured. When NOT to use: do not use for known fractions; use `value` and `max`.
- `label` (string, required): Accessible name applied to the internal progressbar. Always set this to what is progressing, such as "Uploading report.pdf". Without it the element renders but exposes no accessible name, so the catalog contract requires it. When NOT to use: do not use a generic label such as "Loading" when the task can be named more specifically.
- `max` (number, default 100): Total amount. Non-finite, zero or negative values normalize to `100` for presentation and ARIA. When to use: set when a determinate task's total is not 100. When NOT to use: omit for conventional percentage-style progress.
- `shape` ("circular" | "linear", default 'linear'): Structural presentation. Use `linear` in page flows and lists; use `circular` in compact or centered placements. Unknown values render linear. When NOT to use: do not use shape to encode semantic status or task intent.
- `value` (number, default 0): Completed amount. Presentation and ARIA clamp this value to `0..max`; malformed values fall back to `0`. Ignored while `indeterminate` is set. When to use: set with `max` for determinate task advancement. When NOT to use: do not set a fabricated value for unknown-duration work; set `indeterminate` instead.

## JavaScript properties

None.

## Slots

None.

## Parts

- `indicator`: The advancing fill or arc: indicator ink and indeterminate animation.
- `track`: The full channel or ring: track ink and radius/stroke geometry.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-duration-medium-2`: Medium motion duration 2. Material 3 uses 300ms and Onmars uses 240ms. Default: onmars `var(--ki-duration-moderate)`, material3 `300ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-progress-circular-size`: dimension used by the progress component for circular size. Default: onmars `var(--ki-space-12xl)`, material3 `var(--ki-space-14xl)`.
- `--ki-progress-circular-track-width`: dimension used by the progress component for circular track width. Default: `var(--ki-space-xs)`.
- `--ki-progress-indeterminate-duration`: duration used by the progress component for progress indeterminate duration. Default: `1600ms`.
- `--ki-progress-indicator-color`: Fill of the progress indicator. Change it to adjust the accent on the completed portion. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-progress-linear-radius`: dimension used by the progress component for linear radius. Default: `var(--ki-radius-round)`.
- `--ki-progress-linear-thickness`: dimension used by the progress component for linear thickness. Default: `var(--ki-space-xs)`.
- `--ki-progress-track-color`: color used by the progress component for track color. Default: `var(--ki-surface-s3)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
