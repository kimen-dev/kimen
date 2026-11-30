import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<ki-button id="new-run" type="button" size="sm">New run</ki-button>
<ki-button id="import-data" type="button" size="sm" variant="outline">Import data</ki-button>
<ki-button id="share-data" type="button" size="sm" variant="outline">Share</ki-button>
<ki-tour open current="1">
  <ki-tour-step for="new-run" heading="Start a run">Create a new run.</ki-tour-step>
  <ki-tour-step for="import-data" heading="Bring your own data">Import a CSV or connect a database.</ki-tour-step>
  <ki-tour-step for="share-data" heading="Share what you learned">Invite your workspace to view the run.</ki-tour-step>
</ki-tour>`,
} satisfies VisualGallery;
