# ki-stack-trace

> Reads and copies Node stack traces with project frames visible first.

## When to use

display error context with optional file and line links owned by the application.

## When not to use

render general terminal output or parse source code.

## Examples

# ki-stack-trace

Read and copy a Node stack trace with internal frames folded.

```html
<ki-stack-trace trace="Error: failed to load
    at load (src/tasks.ts:14:2)
    at run (node:internal/task:2:5)"></ki-stack-trace>
```

```js
trace.resolveFrameHref = ({ file, line }) => `/source?file=${encodeURIComponent(file)}#L${line}`;
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-stack-trace`: the default, only the tokens ki-stack-trace needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `copied-label` (string, default 'Copied'): Feedback after copying.
- `copy-error-label` (string, default 'Could not copy the stack trace'): Feedback when copying fails.
- `copy-label` (string, default 'Copy stack trace'): Accessible copy action name.
- `hide-internal-label` (string, default 'Hide internal frames'): Collapse action.
- `label` (string, default 'Stack trace'): Accessible label of the stack and frame list.
- `show-internal-label` (string, default 'Show {count} internal frames'): Expand action. The frame count replaces {count}.
- `trace` (string, required, default ''): The original Node stack trace as plain text.

## JavaScript properties

- `resolveFrameHref` ((frame: KiStackFrameLocation) => string | undefined): Host-only callback creating a source viewer URL for a parsed file and line.

## Slots

None.

## Parts

- `disclosure`: Control revealing internal frames.
- `frames`: Ordered trace lines.
- `trace`: Stack trace container.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-button-secondary-neutral-hover-bg`: Fill of the neutral secondary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-bg`: Resting fill of the neutral secondary button. Onmars v2 uses white. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-border`: Top and inline border color of the neutral secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-rest-fg`: Neutral secondary button text color at rest. Default: `var(--ki-text-high-em)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-line-height`: dimension used by the button component for sm line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-button-sm-padding-inline`: Border-inclusive inline inset at sm (8px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-md)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-rule-width`: The width of a hairline rule separating adjacent content. Default: `var(--ki-size-border-hairline)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-stack-trace-frame-fg`: Frame fg. Default: `var(--ki-text-high-em)`.
- `--ki-stack-trace-internal-fg`: Internal fg. Default: `var(--ki-text-med-em)`.
- `--ki-stack-trace-mono`: Mono. Default: `var(--ki-typography-family-mono)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
