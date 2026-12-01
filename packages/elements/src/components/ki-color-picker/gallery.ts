import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-color-picker label="Accent colour" name="accent" value="#bc4c26"
  swatches="#bc4c26,#1a9a8a,#4a63c7"></ki-color-picker>
<ki-color-picker label="Series colour" value="#1a9a8a" inline
  swatches="#bc4c26,#1a9a8a,#4a63c7,#d35d86"></ki-color-picker>
<ki-color-picker label="Disabled colour" value="#4a63c7" disabled></ki-color-picker>`,
} satisfies VisualGallery;
