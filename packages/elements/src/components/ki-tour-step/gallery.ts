import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import { openTour } from '../ki-tour/gallery';

export default {
  minHeight: 450,
  html: `<ki-button id="tour-import" size="sm" type="button">Import</ki-button>
<ki-tour>
  <ki-tour-step for="tour-import" heading="Import data">Choose a CSV.</ki-tour-step>
</ki-tour>`,
  prepare: openTour,
} satisfies VisualGallery;
