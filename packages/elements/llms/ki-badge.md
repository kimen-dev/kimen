# ki-badge

> A static, non-interactive status pill.

## When to use

annotate an entity with short status text (a state, a
category) whose meaning is carried by the label itself; the tone color
only reinforces the text, it never replaces it.

## When not to use

feedback that must be announced (that is
ki-alert's job — the badge has no live region), an interactive
chip, filter or button, empty content (the label IS the meaning), or a
notification-counter overlay (use ki-counter).

## Examples

The slotted label is the sole carrier of meaning; `tone` only reinforces it with the `--ki-badge-{tone}-*` token colors, and an unrecognized value keeps the neutral appearance:

```html
<ki-badge>Draft</ki-badge>
<ki-badge tone="info">Beta</ki-badge>
<ki-badge tone="success">Active</ki-badge>
<ki-badge tone="warning">Trial ends soon</ki-badge>
<ki-badge tone="danger">Suspended</ki-badge>
```

`size` selects the metric scale (`sm` or `md`, default `md`):

```html
<ki-badge tone="success" size="sm">Synced</ki-badge>
```

A typical placement — trailing status on a list entry:

```html
<ki-list>
  <ki-list-item>
    Production deploy
    <ki-badge slot="end" tone="success">Healthy</ki-badge>
  </ki-list-item>
</ki-list>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-badge`: the default, only the tokens ki-badge needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `size` ("md" | "sm" | "xs", default 'md'): Metric scale (`--ki-badge-{size}-*` tokens): 20, 24 or 28px tall in onmars, with 12px text at every size. An unrecognized value falls back to the `md` metrics the same way.
- `tone` ("danger" | "info" | "neutral" | "success" | "warning", default 'neutral'): Semantic intent, never appearance: each tone resolves its colors from the `--ki-badge-{tone}-*` tokens. An unrecognized value matches no style selector, so the badge keeps the neutral appearance (fallback by CSS construction — no validation code).

## JavaScript properties

None.

## Slots

- (default): The label: short status text, the sole carrier of meaning.

## Parts

- `badge`: The pill: background, foreground, border, radius, metrics and typography.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-badge-backdrop-filter`: Complete backdrop filter for the neutral badge surface. Default: `var(--ki-effect-component-backdrop-filter)`.
- `--ki-badge-border-width`: Border width of colored badges. Onmars leaves them borderless and gives neutral badges a separate border. Material 3 sets its own width. Default: onmars `var(--ki-space-zero)`, material3 `0.0625rem`.
- `--ki-badge-danger-bg`: Danger badge fill. The translucent tint adapts to the scheme and mixes with the surface beneath it. Default: onmars `var(--ki-surface-danger-tint)`, material3 `var(--ki-surface-danger-base-em)`.
- `--ki-badge-danger-border`: color used by the badge component for danger border. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-danger-low-em)`.
- `--ki-badge-danger-fg`: color used by the badge component for danger foreground. Default: `var(--ki-text-danger-high-em)`.
- `--ki-badge-font-family`: font family used by the badge component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-badge-font-weight`: font weight used by the badge component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-badge-info-bg`: Info badge fill. The translucent tint adapts to the scheme and mixes with the surface beneath it. Default: onmars `var(--ki-surface-info-tint)`, material3 `var(--ki-surface-info-base-em)`.
- `--ki-badge-info-border`: color used by the badge component for info border. Default: `var(--ki-outline-none)`.
- `--ki-badge-info-fg`: color used by the badge component for info foreground. Default: `var(--ki-text-info-high-em)`.
- `--ki-badge-md-font-size`: 12px label size for medium badges. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-badge-md-height`: Height at size md (28px). Default: `var(--ki-space-9xl)`.
- `--ki-badge-md-line-height`: Line height at size md (16px). Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-badge-md-padding-inline`: Inline padding at size md (10px). Default: `var(--ki-space-lg)`.
- `--ki-badge-md-radius`: Radius at size md (8px). Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-badge-neutral-bg`: Neutral badge fill. Onmars v2 uses opaque white and Material 3 uses the raised s2 surface. Default: onmars `var(--ki-surface-s3)`, material3 `var(--ki-surface-s2)`.
- `--ki-badge-neutral-border`: Neutral badge border color. Adjust the neutral border width separately. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-low-em)`.
- `--ki-badge-neutral-border-width`: Neutral badge border width (1px). Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-badge-neutral-fg`: color used by the badge component for neutral foreground. Default: `var(--ki-text-high-em)`.
- `--ki-badge-sm-font-size`: dimension used by the badge component for sm font size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-badge-sm-height`: dimension used by the badge component for sm height. Default: `var(--ki-space-7xl)`.
- `--ki-badge-sm-line-height`: dimension used by the badge component for sm line height. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-badge-sm-padding-inline`: Inline padding at size sm (8px). Default: `var(--ki-space-md)`.
- `--ki-badge-sm-radius`: Radius at size sm (8px). Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-badge-success-bg`: Success badge fill. The translucent tint adapts to the scheme and mixes with the surface beneath it. Default: onmars `var(--ki-surface-success-tint)`, material3 `var(--ki-surface-success-base-em)`.
- `--ki-badge-success-border`: color used by the badge component for success border. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-success-low-em)`.
- `--ki-badge-success-fg`: color used by the badge component for success foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-badge-warning-bg`: Warning badge fill. The translucent tint adapts to the scheme and mixes with the surface beneath it. Default: onmars `var(--ki-surface-warning-tint)`, material3 `var(--ki-surface-warning-base-em)`.
- `--ki-badge-warning-border`: color used by the badge component for warning border. Default: `var(--ki-outline-none)`.
- `--ki-badge-warning-fg`: color used by the badge component for warning foreground. Default: `var(--ki-text-warning-high-em)`.
- `--ki-badge-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-badge-xs-height`: dimension used by the badge component for xs height (Tag 10106:4651 xs: 20px). Default: `var(--ki-space-5xl)`.
- `--ki-badge-xs-line-height`: dimension used by the badge component for xs line height (caption_2 16px, the same height as caption_1). Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-badge-xs-padding-inline`: Inline padding at size xs (6px). Default: `var(--ki-space-sm)`.
- `--ki-badge-xs-radius`: Radius at size xs. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-effect-component-secondary-default-shadow`: Resting secondary surface shadow and inner highlight. Set the shared backdrop filter separately to add blur. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 1px 3px 1px rgba(0,0,0,0.15)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-outline-secondary-button-bottom`: semantic color for outline secondary button bottom. Default: onmars `light-dark(rgba(24,22,19,0.14),rgba(255,250,240,0.14))`, material3 `light-dark(var(--ki-color-black-8),var(--ki-color-white-12))`.
