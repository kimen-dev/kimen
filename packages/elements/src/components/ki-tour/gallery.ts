import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export const openTour: NonNullable<VisualGallery['prepare']> = async (wrapper) => {
  const tour = wrapper.querySelector('ki-tour');
  if (tour) tour.open = true;
  await settleFrames(2);
};

export default {
  minHeight: 450,
  html: `<ki-button id="new-run" type="button" size="sm">New run</ki-button>
<ki-button id="import-data" type="button" size="sm" variant="outline">Import data</ki-button>
<ki-button id="share-data" type="button" size="sm" variant="outline">Share</ki-button>
<ki-tour current="1">
  <ki-tour-step for="new-run" heading="Start a run">Create a new run.</ki-tour-step>
  <ki-tour-step for="import-data" heading="Bring your own data">Import a CSV or connect a database.</ki-tour-step>
  <ki-tour-step for="share-data" heading="Share what you learned">Invite your workspace to view the run.</ki-tour-step>
</ki-tour>`,
  prepare: openTour,
} satisfies VisualGallery;
