# ki-show-more

> Shortens long prose or code in place with a disclosure control.

## When to use

preview long answers, notes or tool output until the reader asks for more.

## When not to use

hide required instructions or interactive content. Use a disclosure with a heading for rich interactive content.

## Examples

# Using ki-show-more

Use the default slot for prose or literal code. For code, `all-lines-label` accepts the `{count}` placeholder. The control appears when the output is longer than the preview. Expansion is immediate and preserves keyboard focus. Keep interactive content and essential instructions outside the preview.

```html
<ki-show-more lines="3">The billing rollout is complete. All three regions are serving the new release. The smoke checks passed and the support team has the updated runbook. The release report contains timestamps, owners and the rollback procedure.</ki-show-more>
```

Wide code scrolls horizontally in the collapsed preview. Name that keyboard-focusable region with `code-preview-label`.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-show-more`: the default, only the tokens ki-show-more needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `all-lines-label` (string, default 'Show all {count} lines'): Localized label template for expanding code. {count} is the total line count.
- `code-preview-label` (string, default 'Code preview'): Accessible name of the scrollable code preview.
- `less-label` (string, default 'Show less'): Localized label for collapsing the expanded output.
- `lines` (number | undefined): Lines shown while collapsed. Defaults to three for prose and six for code.
- `more-label` (string, default 'Show more'): Localized label for expanding prose.
- `open` (boolean, default false): Whether the full content is visible.
- `variant` ("code" | "text", default 'text'): Use code for newline-separated text with monospaced styling.

## Slots

- (default): Noninteractive prose or literal plain text for the code variant.

## Parts

- `body`: The full content, including the lines below the fold.
- `content`: The clipping boundary.
- `toggle`: The button that expands or collapses the content.

## Events

- `ki-toggle` (CustomEvent<KiShowMoreToggleDetail>): Reports the open state after the reader activates the toggle.

## Methods

None.

## CSS custom properties

- `--ki-button-border-width`: Border width (1px when enabled), drawn inside the padding so the label stays in place. Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-button-focus-ring-color`: color used by the button component for focus ring color. Default: `var(--ki-focus-ring-color)`.
- `--ki-button-focus-ring-offset`: dimension used by the button component for focus ring offset. Default: `var(--ki-focus-ring-offset)`.
- `--ki-button-focus-ring-shadow`: 3px focus glow. Pair it with the opaque focus indicator. Default: `var(--ki-focus-primary)`.
- `--ki-button-focus-ring-width`: dimension used by the button component for focus ring width. Default: `var(--ki-focus-ring-width)`.
- `--ki-button-font-family`: font family used by the button component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-hover-fg`: Neutral quaternary button text color on hover. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-gap`: 4px gap between the icon and label on xs buttons. Default: `var(--ki-space-xs)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xs-line-height`: dimension used by the button component for xs line height (caption_2 16px, the same height as caption_1). Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-button-xs-min-target`: dimension used by the button component for xs min target. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-padding-inline`: Border-inclusive inline inset at xs (6px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-sm)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-card-bg`: Card background. Keep it distinct from the inset media surface. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-code-bg`: Solid backing for the header and source. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-surface-s1)`.
- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-fg`: Default source ink. Default: `var(--ki-text-high-em)`.
- `--ki-code-font-family`: Typeface for source and line numbers. Default: `var(--ki-typography-family-mono)`.
- `--ki-code-font-size`: Compact text size for caption and source. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-code-padding`: Inset of the source and leading caption edge. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-code-radius`: Corner radius of the figure. Default: onmars `var(--ki-card-radius)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-corner-panel`: Corner radius for an outlined content panel. Default: `var(--ki-radius-component-lg)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-show-more-code-line-height`: Code line spacing. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-show-more-content-fg`: Prose ink. Default: `var(--ki-text-high-em)`.
- `--ki-show-more-content-line-height`: Prose line spacing. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-show-more-control-gap`: Gap above the disclosure control. Default: `var(--ki-layout-spacing-md)`.
- `--ki-surface-s1`: semantic color for surface s1. Default: onmars `light-dark(var(--ki-color-gray-50),var(--ki-color-dark-900))`, material3 `light-dark(#f7f2fa,#1d1b20)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
