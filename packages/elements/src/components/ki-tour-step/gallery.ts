import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<ki-button id="tour-import" size="sm" type="button">Import</ki-button>
<ki-tour open>
  <ki-tour-step for="tour-import" heading="Import data">Choose a CSV.</ki-tour-step>
</ki-tour>`,
} satisfies VisualGallery;
