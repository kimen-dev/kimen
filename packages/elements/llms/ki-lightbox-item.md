# ki-lightbox-item

> Declares an image and caption in a ki-lightbox.

## When to use

Supply a gallery image in HTML or in a guarded UI spec.

## When not to use

Use ki-image when the image belongs inline on the page.

## Examples

# ki-lightbox-item examples

Declare one image in a lightbox gallery.

```html
<ki-image lightbox="gallery" lightbox-item="coast" src="/images/coast-thumb.webp" alt="Coast at dusk"></ki-image>
<ki-lightbox id="gallery">
  <ki-lightbox-item id="coast" src="/images/coast.webp" alt="Coast at dusk" caption="View from the ridge"></ki-lightbox-item>
  <ki-lightbox-item src="/images/dunes.webp" alt="Dunes at sunset"></ki-lightbox-item>
</ki-lightbox>
```

Supply a relative or HTTP(S) `src` and describe the image in `alt`. Use `caption` for context displayed alongside the image.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-lightbox-item`: the default, only the tokens ki-lightbox-item needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `alt` (string, required, default ''): Image description and modal name.
- `caption` (string | undefined): Optional plain-text caption.
- `src` (string, required, default '', URL): Relative or HTTP(S) image URL.

## JavaScript properties

None.

## Slots

None.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

None.
