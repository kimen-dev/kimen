# ki-lightbox examples

View, zoom and download gallery images in a modal.

```html
<ki-image lightbox="gallery" src="/images/coast.webp" alt="Coast at dusk"></ki-image>
<ki-lightbox id="gallery">
  <ki-lightbox-item src="/images/coast.webp" alt="Coast at dusk" caption="View from the ridge"></ki-lightbox-item>
  <ki-lightbox-item src="/images/dunes.webp" alt="Dunes at sunset"></ki-lightbox-item>
</ki-lightbox>
```

Set the `items` property or declare `ki-lightbox-item` children. Use each image's description as its `alt` and any additional context as a `caption`.

Point an informative `ki-image` at the viewer's ID through its `lightbox` attribute. The image becomes a keyboard-accessible invoker. An external button can call `show(index, invoker)` to specify which control receives focus on close. Use the zero-based `index` and `open` properties to control the viewer from an application.

Use the arrows, swipe or select a thumbnail to change the active image. Escape closes and restores focus. While zoomed, focus the image stage to pan it with the keyboard. The position is announced and the active image's description names the dialog.
