# ki-json-viewer

> Inspect a JSON value with foldable branches, syntax colors and clipboard controls.

## When to use

inspect nested tool results or API responses.

## When not to use

display editable source or compare records in a table.

## Examples

# ki-json-viewer examples

Use JSON Viewer for tool results and API responses. Pass a JSON value through the JavaScript `value` property, or pass serialized JSON through `json`. A direct child script with type `application/json` is also supported in authored HTML. The copy controls use JSON Pointer paths and serialize values as JSON. Branches show 25 children at a time and long strings reveal more on demand. Tab to a branch and press Enter or Space to toggle it.

## Expanded

```html
<ki-json-viewer label="Tool result" expand="2" json='{"tool":"search","input":{"query":"form"},"count":3,"partial":false,"error":null}'></ki-json-viewer>
```

## Folded

```html
<ki-json-viewer label="Folded response" expand="0" json='[1,2,3]'></ki-json-viewer>
```

## Invalid

```html
<ki-json-viewer label="Invalid input" json="{"></ki-json-viewer>
```

## Large

```html
<ki-json-viewer label="Paged array" copyable="false" json='[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25]'></ki-json-viewer>
```

Each member uses a route icon for Copy path and the standard copy icon for Copy value.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-json-viewer`: the default, only the tokens ki-json-viewer needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `copied-label` (string, default 'Copied'): Clipboard success announcement.
- `copy-error-label` (string, default "Couldn't copy"): Clipboard failure announcement.
- `copy-label` (string, default 'Copy value'): Name for the whole-value and per-member copy controls.
- `copy-path-label` (string, default 'Copy path'): Name for the JSON Pointer copy controls.
- `copyable` (boolean, default true): Offer whole-value and per-member clipboard controls.
- `expand` (number, default 1): Initially expanded levels, starting at the root.
- `invalid-label` (string, default 'No valid JSON'): Message for invalid or missing JSON.
- `json` (string | undefined, required): Serialized JSON input. Authored HTML may alternatively contain script[type="application/json"].
- `label` (string, default 'JSON'): Visible header and accessible viewer name.
- `more-label` (string, default 'Show more'): Label for progressive disclosure of a large value.
- `root-label` (string, default 'Root'): Name for the root disclosure.

## Slots

None.

## Parts

- `frame`: The viewer surface.
- `header`: Title and whole-value copy control.
- `row`: A value and its disclosure and clipboard controls.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-comment`: Supporting syntax ink for comments. Default: `var(--ki-text-supporting)`.
- `--ki-code-font-family`: Typeface for source and line numbers. Default: `var(--ki-typography-family-mono)`.
- `--ki-code-font-size`: Compact text size for caption and source. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-code-keyword`: Syntax ink for keywords. Default: `var(--ki-text-primary-high-em)`.
- `--ki-code-line-height`: Line box height for caption and source. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-code-number`: Syntax ink for numbers. Default: `var(--ki-text-warning-high-em)`.
- `--ki-code-padding`: Inset of the source and leading caption edge. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-code-radius`: Corner radius of the figure. Default: `var(--ki-radius-component-lg)`.
- `--ki-code-string`: Syntax ink for strings. Default: `var(--ki-text-success-high-em)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-json-viewer-bg`: Viewer surface. Default: `var(--ki-code-bg)`.
- `--ki-json-viewer-fg`: Viewer text. Default: `var(--ki-code-fg)`.
- `--ki-json-viewer-frame-bg`: Default bg for the rendered json-viewer. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-json-viewer-bg)`.
- `--ki-json-viewer-radius`: Card corner radius. Default: onmars `var(--ki-card-radius)`, material3 `initial`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
