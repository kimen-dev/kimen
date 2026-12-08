# ki-sources

> A disclosure with the ordered sources behind an answer.

## When to use

To show the evidence behind an answer. Add direct `ki-source`
children and place `ki-citation` markers next to the claims they support.

## When not to use

For ordinary navigation, unrelated links, or form controls.

## Examples

# Using Sources

Put a citation immediately after the clause it supports. Put the source
definitions directly inside the corresponding disclosure. The list shows
sources in order of first citation and adds uncited sources in declaration order.

```html
<p>The study design<ki-citation ref="methods"></ki-citation> explains the results.</p>
<ki-sources>
  <ki-source
    id="methods"
    href="https://example.org/methods"
    title="Study design"
    snippet="How the study ran."
  ></ki-source>
</ki-sources>
```

Use `open` to start with the list expanded. Use unique source identifiers
within each document or shadow root. Hover or focus a citation to see its
title and hostname. Activate it to expand the list and focus the title link.
The card links can be used independently of the inline markers.

When importing individual elements, register all three tags with their
respective `defineCustomElement()` functions. Use `citationRef` and
`sourceTitle` as component props in JSX. In a guarded spec, use keys
`ref`, `source-id`, `title` and `href` on their respective nodes. Put
the citation in a `div` primitive if it shares a line with text.

Provide the local language through `label-template`, `source-count-label`,
and `sources-count-label`. Titles and snippets are plain text. HTTP(S) URLs
and relative web references work in authored HTML. Guarded specs also follow
the application's allowed-origin policy.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-sources`: the default, only the tokens ki-sources needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `open` (boolean, default false): Whether the disclosure is expanded. Set to show the list initially.
- `source-count-label` (string, default '{count} source'): Localized summary when there is one source. Use `{count}` for its number.
- `sources-count-label` (string, default '{count} sources'): Localized summary for multiple sources. Use `{count}` for their number.

## JavaScript properties

None.

## Slots

- (default): Direct `ki-source` definitions for this answer.

## Parts

- `disclosure`: Native expandable section.
- `domain`: Hostname derived from the link destination.
- `list`: Ordered list of sources.
- `number`: Source order marker inside the card.
- `snippet`: Optional excerpt.
- `source`: Source card with a link or a local excerpt.
- `summary`: Disclosure control with the localized source count.
- `title`: Visible title of the link.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-source-card-backdrop-filter`: Complete backdrop filter for a source card. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-source-card-bg`: Resting background of a source card. Default: `var(--ki-surface-s0)`.
- `--ki-source-card-bg-image`: Optional decorative image over a source card. Default: `var(--ki-surface-image-none)`.
- `--ki-source-card-border`: Border color of a source card. Default: `var(--ki-outline-low-em)`.
- `--ki-source-card-border-width`: Border width of a source card. Default: `var(--ki-source-reference-hairline)`.
- `--ki-source-card-fg`: Text on a resting source card. Default: `var(--ki-text-high-em)`.
- `--ki-source-card-hover-bg`: Background of a hovered source card. Default: `var(--ki-surface-s1)`.
- `--ki-source-card-hover-fg`: Text on a hovered source card. Default: `var(--ki-text-high-em)`.
- `--ki-source-card-padding`: Inset around source card content. Default: `var(--ki-source-reference-card-padding)`.
- `--ki-source-card-radius`: Corner radius of a source card. Default: `var(--ki-source-reference-card-radius)`.
- `--ki-source-number-bg`: Background of the number in a source card. Default: `var(--ki-surface-s2)`.
- `--ki-source-number-fg`: Text color of the number in a source card. Default: `var(--ki-text-high-em)`.
- `--ki-source-number-radius`: Corner radius of the number in a source card. Default: `var(--ki-source-reference-marker-radius)`.
- `--ki-source-number-size`: Minimum size of the number in a source card. Default: `var(--ki-glyph-size-lg)`.
- `--ki-sources-list-gap`: Gap between source cards. Default: `var(--ki-source-reference-list-gap)`.
- `--ki-sources-max-inline-size`: Maximum line length of the source disclosure. Default: `var(--ki-source-reference-list-width)`.
- `--ki-sources-summary-bg`: Background of the source-count control. Default: onmars `var(--ki-surface-special-secondary-alpha-base)`, material3 `var(--ki-surface-s0)`.
- `--ki-sources-summary-border`: Edge color of the source-count control. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-sources-summary-border-width`: Border width drawn inside the source-count control's padding. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-sources-summary-chevron-size`: Size of the source-count chevron. Default: `var(--ki-space-3xl)`.
- `--ki-sources-summary-fg`: Text on the source-count control. Default: `var(--ki-text-high-em)`.
- `--ki-sources-summary-font-size`: Label size of the source-count control. Default: `var(--ki-typography-size-body-1)`.
- `--ki-sources-summary-font-weight`: Label weight of the source-count control. Default: onmars `var(--ki-typography-weight-body-medium)`, material3 `initial`.
- `--ki-sources-summary-gap`: Gap between the source count and chevron. Default: `var(--ki-space-sm)`.
- `--ki-sources-summary-height`: Minimum height of the source-count control. Default: onmars `var(--ki-space-10xl)`, material3 `var(--ki-space-zero)`.
- `--ki-sources-summary-hover-bg`: Hovered and pressed background of the source-count control. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `initial`.
- `--ki-sources-summary-hover-overlay`: Hover and press layer over the source-count control. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `initial`.
- `--ki-sources-summary-label-padding-inline`: Extra inset before the count, as on a button label. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-sources-summary-layout`: Source-count layout with a custom chevron. Default: onmars `flex`, material3 `initial`.
- `--ki-sources-summary-marker`: Native marker of the source-count control. Default: onmars `none`, material3 `initial`.
- `--ki-sources-summary-padding-inline`: Border-inclusive inline inset. The count adds --ki-sources-summary-label-padding-inline at the start. Default: onmars `var(--ki-space-md)`, material3 `var(--ki-space-zero)`.
- `--ki-sources-summary-pressed-scale`: Scale of the source-count control while pressed. Default: onmars `var(--ki-scale-pressed)`, material3 `initial`.
- `--ki-sources-summary-radius`: Corner radius of the source-count control. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
