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
