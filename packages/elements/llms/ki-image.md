# ki-image

> Displays one accessible image in a reserved frame, with an optional caption and a fallback if the source is refused or fails to load.

## When to use

to show a photo, illustration, or diagram with a predictable
layout. Supply task-relevant alt text, or mark purely decorative media as
decorative. Set an explicit ratio when the layout must stay fixed.

## When not to use

for a background decoration, a video, or an interactive
control unrelated to viewing an image. Use lightbox to open a gallery.

## Examples

# Using ki-image

Give an informative image alt text that describes the detail the reader needs.
An explicit ratio reserves the same frame while the image loads and when the
fallback appears. Add supporting context in the caption slot.

```html
<ki-image src="/hills.jpg" alt="Low green hills under a pale sky" ratio="16:9">
  <span slot="caption">View from the ridge</span>
</ki-image>
```

Use `contain` when the whole image must stay visible. The fallback for this
example is named `Image unavailable: Office floor plan` if the source fails.

```html
<ki-image src="/floor-plan.png" alt="Office floor plan" ratio="4:3" fit="contain"></ki-image>
```

Use `decorative` for ornamentation. The image and fallback stay out of the
accessibility tree.

```html
<ki-image src="/divider.svg" decorative radius="none"></ki-image>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-image`: the default, only the tokens ki-image needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `alt` (string | undefined): Describe what the image shows for the task at hand. Required and nonblank for an informative image. Omit it for a decorative image.
- `decorative` (boolean, default false): Hide the media from assistive technology when it conveys no information.
- `fallback-label` (string, default 'Image unavailable'): Localizable fallback label. An informative fallback appends the image's description, when available, to this label.
- `fit` ("contain" | "cover", default 'cover'): Cover fills the frame. Contain preserves the whole image in it.
- `lightbox` (string | undefined, ID of another element of the same spec): Same-tree ki-lightbox ID. Use with lightbox-item on a named, informative image.
- `lightbox-item` (string | undefined, ID of another element of the same spec): Stable ID of the item within the referenced gallery.
- `loading` ("eager" | "lazy", default 'lazy'): Native loading hint. Use eager for a critical image above the fold.
- `open-image-label` (string, default 'Open image: {alt}'): Localizable invoker name. The image description replaces {alt}.
- `radius` ("lg" | "md" | "none", default 'lg'): Corner radius of the media frame.
- `ratio` ("16:9" | "1:1" | "3:2" | "4:3" | "auto", default 'auto'): An explicit ratio reserves the same frame before load and on failure. Auto reserves 16:9 first and uses the intrinsic ratio after load.
- `src` (string, required, URL): Relative or HTTP(S) image URL. Refused sources are left unloaded.

## JavaScript properties

None.

## Slots

- `caption`: Optional visible context displayed below the media in a figcaption.

## Parts

- `caption`: The figcaption carrying the slotted caption.
- `fallback`: The unavailable-image indicator inside the frame.
- `figure`: The figure containing the frame and optional caption.
- `frame`: The reserved media box and its shape and backing surface.
- `image`: The native image and its fit within the frame.
- `invoker`: The optional button that opens the image viewer.

## Events

- `ki-error` (CustomEvent<void>): Reports a load failure or rejected URL once per source attempt. Bubbles and crosses shadow boundaries so consumers can observe it on a surface.

## Methods

None.

## CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-image-caption-fg`: Text colour of the visible caption. Default: `var(--ki-text-supporting)`.
- `--ki-image-caption-font-family`: Typeface of the visible caption. Default: `var(--ki-typography-family-body)`.
- `--ki-image-caption-font-size`: Type size of the visible caption. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-image-caption-gap`: Space between the image frame and its caption. Default: `var(--ki-spacing-media-caption)`.
- `--ki-image-caption-line-height`: Line height of the visible caption. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-image-fallback-backdrop-filter`: Complete filter applied behind the media surface. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-image-fallback-bg`: Solid fill behind the image and fallback symbol. Default: `var(--ki-surface-s2)`.
- `--ki-image-fallback-bg-image`: Optional background image over the media fill. Default: `var(--ki-surface-image-none)`.
- `--ki-image-fallback-fg`: Foreground of the fallback symbol. Default: `var(--ki-text-med-em)`.
- `--ki-image-fallback-icon-size`: Inline and block size of the unavailable-image symbol. Default: `var(--ki-glyph-size-md)`.
- `--ki-image-fallback-icon-stroke-width`: Stroke width of the unavailable-image symbol. Default: `var(--ki-glyph-stroke-width)`.
- `--ki-image-radius`: Corner radius of the default media frame. Default: `var(--ki-radius-component-lg)`.
- `--ki-image-radius-md`: Corner radius of the medium media frame. Default: `var(--ki-radius-component-md)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-surface-hover-overlay-inverse`: semantic color for surface hover overlay inverse. Default: onmars `light-dark(var(--ki-color-black-3),var(--ki-color-white-3))`, material3 `light-dark(var(--ki-color-white-8),var(--ki-color-black-8))`.
- `--ki-surface-pressed-overlay-inverse`: Pressed overlay for light-toned fills such as secondary buttons. It strengthens the hover overlay from 3% to 5% in either scheme. Default: onmars `light-dark(var(--ki-color-black-5),var(--ki-color-white-5))`, material3 `var(--ki-color-black-5)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
