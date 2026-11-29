import { row } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: [
    // Compare square and rounded shapes with the same data, mask and four-module quiet-zone
    // floor.
    row(
      '<ki-qr value="https://onmars.dev" label="Open onmars.dev on your phone"></ki-qr>' +
        '<div style="--ki-qr-module-radius:4px;--ki-qr-finder-radius:14px;">' +
        '<ki-qr value="https://onmars.dev" label="Open onmars.dev on your phone"></ki-qr>' +
        '</div>',
    ),
  ].join(''),
} satisfies VisualGallery;
