import '../../../icons/circle-x.js';

import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<div style="padding-inline-start:clamp(0px, calc(100% - var(--ki-button-lg-height)), var(--ki-size-surface-xs))"><ki-notification-center open settings-label="Notification settings" view-all-label="View all notifications">
  <ki-notification value="mention" heading="Ana mentioned you" group="Today" time="4 min ago" actor="AG" mention>Can you check the dark palette?</ki-notification>
  <ki-notification value="deployment" heading="Deploy failed" group="Today" time="18 min ago" icon-name="circle-x" action-label="View logs">Search index</ki-notification>
  <ki-notification value="report" heading="Weekly report is ready" group="Earlier" time="Yesterday" read></ki-notification>
</ki-notification-center></div>`,
} satisfies VisualGallery;
