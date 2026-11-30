import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-textarea id="gallery-draft" label="Release summary" value="Charts and tables are ready."></ki-textarea>
<ki-writing-assistant for="gallery-draft" versions='["Charts are ready.","Charts and tables are ready."]' suggestion="The release includes charts and tables."></ki-writing-assistant>
<ki-textarea id="gallery-busy" label="Working draft" value="Check the notes."></ki-textarea>
<ki-writing-assistant for="gallery-busy" loading></ki-writing-assistant>`,
} satisfies VisualGallery;
