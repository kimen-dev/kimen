# ki-mobile-nav

> A fixed or floating navigation bar for the main destinations of a phone layout.

## When to use

Place after the main content of a narrow layout. Supply three to five direct ki-mobile-nav-item children and mark the current page on its item. The host reserves room for the bar in normal flow.

## When not to use

Use buttons for actions. Use TopNav or Sidebar on wide layouts or when there are more than five destinations.

## Examples

# Using ki-mobile-nav

Use one bottom navigation bar for the three to five top-level destinations in
the phone layout. Place it after the content. The host reserves space in the
app shell so the last content can scroll above the links.

```js
import '@kimen/elements/icons/house';
import '@kimen/elements/icons/search';
import '@kimen/elements/icons/inbox';
```

```html
<main>
  <!-- App content -->
</main>
<ki-mobile-nav label="Main" variant="floating">
  <ki-mobile-nav-item href="/" icon-name="house" current>Home</ki-mobile-nav-item>
  <ki-mobile-nav-item href="/search" icon-name="search">Search</ki-mobile-nav-item>
  <ki-mobile-nav-item href="/inbox" icon-name="inbox" count="3">Inbox</ki-mobile-nav-item>
</ki-mobile-nav>
```

Omit `variant` for an edge-to-edge bar. When switching to TopNav or Sidebar,
use one app breakpoint to hide this bar and show the wider navigation.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-mobile-nav`: the default, only the tokens ki-mobile-nav needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string, default 'Main'): Accessible name of the landmark. Supply a distinct name when the page has more than one navigation landmark.
- `variant` ("fixed" | "floating", default 'fixed'): Place the bar edge to edge or inset it as a raised surface.

## Slots

- (default): Three to five direct ki-mobile-nav-item destinations.

## Parts

- `bar`: The native navigation landmark and painted bar.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-mobile-nav-backdrop-filter`: Complete optional backdrop filter for either bar variant. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-mobile-nav-bar-align-items`: Block-axis destination alignment within the bar. Default: onmars `var(--ki-layout-keyword-center)`, material3 `var(--ki-layout-keyword-stretch)`.
- `--ki-mobile-nav-bg`: Fixed bar surface. Default: `var(--ki-surface-s0)`.
- `--ki-mobile-nav-bg-image`: Optional decorative image for either bar variant. Default: `var(--ki-surface-image-none)`.
- `--ki-mobile-nav-border`: Stroke along the fixed bar or around the floating bar. Default: `var(--ki-outline-low-em)`.
- `--ki-mobile-nav-border-width`: Bar border width. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-mobile-nav-floating-bg`: Floating bar surface. Default: `var(--ki-surface-raised)`.
- `--ki-mobile-nav-floating-border-inset`: Space reserved for each border inside the floating bar height. Default: onmars `var(--ki-mobile-nav-border-width)`, material3 `var(--ki-space-zero)`.
- `--ki-mobile-nav-floating-inset`: Space beside and below the floating bar. Default: `var(--ki-navigation-bar-bar-inset)`.
- `--ki-mobile-nav-floating-padding`: Inline padding inside the floating bar. Default: `var(--ki-navigation-bar-bar-padding)`.
- `--ki-mobile-nav-floating-radius`: Floating bar corner radius. Default: onmars `var(--ki-card-radius)`, material3 `var(--ki-radius-round)`.
- `--ki-mobile-nav-floating-shadow`: Elevation of the floating bar. Default: onmars `var(--ki-elevation-e3)`, material3 `var(--ki-elevation-e4)`.
- `--ki-mobile-nav-font-family`: Typeface for the bar and its destination labels. Default: `var(--ki-typography-family-body)`.
- `--ki-mobile-nav-height`: Minimum height before the safe area and border are added. Default: onmars `var(--ki-space-16xl)`, material3 `var(--ki-navigation-bar-bar-height)`.
- `--ki-mobile-nav-item-density-adjustment`: Whether destinations respond to regional control density. Default: onmars `var(--ki-scale-unit)`, material3 `var(--ki-scale-zero)`.
- `--ki-mobile-nav-item-margin-inline`: Inset beside a destination. Default: onmars `var(--ki-space-xxs)`, material3 `var(--ki-space-zero)`.
- `--ki-mobile-nav-item-target-min`: Minimum block and inline link target size. Default: onmars `var(--ki-space-14xl)`, material3 `var(--ki-navigation-bar-destination-target)`.
- `--ki-mobile-nav-item-touch-target`: Minimum link size on touch or coarse pointers. Default: onmars `var(--ki-size-target-touch)`, material3 `var(--ki-mobile-nav-item-target-min)`.
