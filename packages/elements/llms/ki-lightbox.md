# ki-lightbox

> A modal viewer for a gallery of images.

## When to use

Show the full image and let people navigate, zoom, and download it.

## When not to use

Use ki-image for inline media or ki-carousel to browse content in place.

## Examples

# ki-lightbox examples

View, zoom and download gallery images in a modal.

```html
<ki-image lightbox="gallery" lightbox-item="coast" src="/images/coast-thumb.webp" alt="Coast at dusk"></ki-image>
<ki-lightbox id="gallery">
  <ki-lightbox-item id="coast" src="/images/coast.webp" alt="Coast at dusk" caption="View from the ridge"></ki-lightbox-item>
  <ki-lightbox-item src="/images/dunes.webp" alt="Dunes at sunset"></ki-lightbox-item>
</ki-lightbox>
```

Set the `items` property or declare `ki-lightbox-item` children. Use each image's description as its `alt` and any additional context as a `caption`.

Set `lightbox` to the viewer’s ID and `lightbox-item` to the gallery image’s ID. A declarative gallery uses the item’s HTML `id`. An array-backed gallery uses the item’s `id` field. A valid reference makes the thumbnail a keyboard-accessible invoker, including when its preview image fails to load. An external button can call `show(index, invoker)` to specify which control receives focus on close. Use the zero-based `index` and `open` properties to control the viewer from an application.

Use the arrows, swipe or select a thumbnail to change the active image. Escape closes and restores focus. While zoomed, drag with the mouse, scroll with touch, or focus the stage to pan with the keyboard. The position is announced and the active image's description names the dialog.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-lightbox`: the default, only the tokens ki-lightbox needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `close-label` (string, default 'Close viewer'): Localized close action.
- `counter-label` (string, default '{index} of {count}'): Localized counter. Supply {index} and {count}.
- `download-label` (string, default 'Download image'): Localized download action.
- `index` (number, default 0, minimum 0): Zero-based index of the active image.
- `label` (string, default 'Image viewer'): Accessible fallback when the image has no description.
- `next-label` (string, default 'Next image'): Localized next action.
- `open` (boolean, default false): Show the modal viewer.
- `previous-label` (string, default 'Previous image'): Localized previous action.
- `thumbnails-label` (string, default 'Gallery images'): Localized name of the image strip.
- `zoom-in-label` (string, default 'Zoom in'): Localized zoom-in action.
- `zoom-out-label` (string, default 'Zoom out'): Localized zoom-out action.

## JavaScript properties

- `items` (KiLightboxImage[]): Gallery images. Takes precedence over declarative children.

## Slots

- (default): Direct ki-lightbox-item declarations, used when items is absent.

## Parts

- `stage`: Scrollable image viewport.
- `thumbnails`: Image navigation strip.
- `toolbar`: Caption, position and actions.

## Events

- `ki-image-change` (CustomEvent<{ index: number }>): Reports the active index when the person navigates.

## Methods

- `hide()` (Promise<void>): Dismiss the viewer and return focus.
- `show(index, invoker)` (Promise<void>): Open a gallery image and optionally name the control that receives focus on close.

## CSS custom properties

- `--ki-button-md-radius`: Corner radius for md buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-md)`, material3 `var(--ki-radius-round)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-icon-button-sm-size`: dimension used by the icon button component for sm box (32px square). Default: `var(--ki-space-10xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-lightbox-max-inline`: Maximum viewer width. Default: `var(--ki-size-surface-xl)`.
- `--ki-lightbox-stage-bg`: Image stage surface. Default: `var(--ki-surface-s2)`.
- `--ki-lightbox-stage-radius`: Image stage corner. Default: `var(--ki-radius-component-md)`.
- `--ki-lightbox-thumb-ring`: Current thumbnail ring. Default: `var(--ki-outline-control)`.
- `--ki-lightbox-thumb-size`: Thumbnail width. Default: `var(--ki-button-md-height)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-supporting`: Supporting text of an enabled control: field labels, placeholders, list secondary lines, quiet button labels and unselected tabs. A role, distinct from the med-em emphasis step it resolves to, so a mode can strengthen enabled supporting text without touching the disabled ink that also draws from med-em (directly, or through text.muted). Default: `var(--ki-text-med-em)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
