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
