import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export const hills = new URL('../ki-image/fixtures/hills.svg?no-inline', import.meta.url).href;
export const coast = new URL(
  '../../../../catalog/browser-tests/fixtures/wide.svg?no-inline',
  import.meta.url,
).href;

export const swipeImages = [
  { id: 'hills', src: hills, alt: 'Low green hills', caption: 'View from the ridge' },
  { id: 'coast', src: coast, alt: 'Wide coastal view', caption: '' },
  {
    id: 'process',
    src: new URL(
      '../../../../animation/browser-tests/fixtures/node-storyboard/process-four-step-1.svg?no-inline',
      import.meta.url,
    ).href,
    alt: 'Process diagram',
    caption: '',
  },
] as const;

export default {
  html: `<ki-lightbox label="Sample gallery" open index="1">
    <ki-lightbox-item src="${hills}" alt="Low green hills"></ki-lightbox-item>
    <ki-lightbox-item src="${coast}" alt="Wide coastal view" caption="View from the ridge"></ki-lightbox-item>
  </ki-lightbox>`,
  width: 820,
  minHeight: 640,
} satisfies VisualGallery;
