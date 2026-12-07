# ki-scroller

> A bounded scroll container that clips its content along one declared axis and replaces platform scrollbar chrome with a token-resolved indicator.

## When to use

a bounded region inside a view whose content can outgrow it:
chat or message panes, code and log blocks, tag rows, sidebar navigation,
tall menus inside cards. Give it bounds (its size comes entirely from your
layout) and a `label` (required: the accessible name of the scroll
region). Scrolling stays native — wheel, touch, keyboard and indicator
drag operate the viewport directly.

## When not to use

page-level scrolling (the browser's job), carousels or
paginated media (ki-carousel with ki-indicator), virtualized long
collections, multi-column tabular data, or nesting scrollers (v1
guarantees a single scroll axis per region). Cross-axis overflow is an
authoring mistake: the scroller scrolls its declared axis only and clips
the other — wrap or size content on the cross axis.

## Examples

A bounded vertical region; the scroller's size comes entirely from your layout and `label` (required) is the accessible name of the scroll region:

```html
<ki-scroller label="Release notes" style="block-size: 12rem">
  <h3>March</h3>
  <p>Indicator fixes and token updates.</p>
  <h3>February</h3>
  <p>Initial scroller release.</p>
</ki-scroller>
```

`orientation="horizontal"` scrolls the inline axis instead; one axis per instance — the cross axis clips, so wrap or size content on it:

```html
<ki-scroller label="Weekly timeline" orientation="horizontal">
  <div style="display: flex; inline-size: max-content; gap: 1rem">
    <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span>
  </div>
</ki-scroller>
```

Scrolling stays native (wheel, touch, arrows, Page Up/Down, Home/End); the viewport joins the Tab order only while content actually overflows, and slotted content keeps its own semantics:

```html
<ki-scroller label="Chat messages" style="block-size: 16rem">
  <ul>
    <li>Morning! Build is green.</li>
    <li>Shipping the docs today.</li>
  </ul>
</ki-scroller>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-scroller`: the default, only the tokens ki-scroller needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string, required): Accessible name of the scroll region ("Release notes", "Chat messages"). Assistive technology receives a `region` with this name whose slotted content keeps its own semantics (FR-006). Documented as required: a scroller without a label renders but exposes no accessible name and fails the accessibility audit (015-ki-progress precedent). The label is never rendered visually.
- `orientation` ("horizontal" | "vertical", default 'vertical'): Declared scroll axis, mapping the design source's `Type` axis: `vertical` (default) scrolls the block axis, `horizontal` the inline axis. One axis per instance; the cross axis clips. A structural axis, never appearance — thickness, shape and colors of the indicator are per-theme `--ki-scroller-*` tokens. An unrecognized value matches no style selector and no `horizontal` code path, so the scroller keeps the default vertical behavior (fallback by CSS construction plus a single strict comparison — no validation code, FR-002/FR-009).

## Slots

- (default): The scrollable content: it keeps its own semantics and sizes the scroll extent along the declared axis.

## Parts

- `viewport`: The scroll viewport: surface, focus ring and, as native scrollbar chrome styled from `--ki-scroller-*` tokens, the indicator.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-scroller-focus-ring-color`: color used by the scroller component for the viewport focus ring: the keyboard-focusable scroll region (FR-005) adopts the ki-dialog focus-ring pair verbatim. Default: `var(--ki-focus-ring-color)`.
- `--ki-scroller-focus-ring-inset`: Distance to move the viewport focus ring inside the clipping edge. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-scroller-focus-ring-offset`: dimension used by the scroller component for the viewport focus ring offset (ki-dialog precedent). Default: `var(--ki-focus-ring-offset)`.
- `--ki-scroller-focus-ring-shadow`: 3px focus glow. Pair it with the opaque focus indicator. Default: onmars `var(--ki-elevation-none)`, material3 `var(--ki-focus-primary)`.
- `--ki-scroller-focus-ring-width`: dimension used by the scroller component for the viewport focus ring width (ki-dialog precedent). Default: `var(--ki-focus-ring-width)`.
- `--ki-scroller-gutter`: dimension used by the scroller component for the clearance on each side of the thumb: the 2px padding-inline of the 8px Scroller rail (rail thickness = thumb-thickness + 2×gutter). Default: onmars `var(--ki-space-xxs)`, material3 `var(--ki-space-zero)`.
- `--ki-scroller-surface`: color used by the scroller component for the viewport surface: transparent in onmars — the scroller shows the consumer's own surface; a theme may resolve a proper surface here (FR-007). Default: `var(--ki-transparent-inverse)`.
- `--ki-scroller-thumb-color`: Scrollbar thumb color. Keep at least 3:1 against the content surface in both schemes. Default: onmars `var(--ki-inverse-white-alpha-48)`, material3 `var(--ki-outline-control)`.
- `--ki-scroller-thumb-min-length`: Minimum length of the thumb along the scroll axis (16px). Longer thumbs reflect the visible fraction. Default: `var(--ki-space-3xl)`.
- `--ki-scroller-thumb-radius`: Corner radius of the thumb. Increase it for rounded ends. Default: onmars `var(--ki-radius-round)`, material3 `var(--ki-radius-0)`.
- `--ki-scroller-thumb-thickness`: 4px thumb thickness. The rail also includes a gutter on each side. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-md)`.
- `--ki-scroller-track-color`: Track background. Set a fill to show the track behind the thumb. Default: `var(--ki-transparent-inverse)`.
- `--ki-scroller-track-inset`: 4px inset at each end of the scrollbar rail. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
