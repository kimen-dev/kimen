import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<div style="padding-inline-start:clamp(0px, calc(100% - var(--ki-button-lg-height)), var(--ki-size-surface-xs))"><ki-notification-center open>
  <ki-notification value="deployment" heading="Deploy failed" group="Today" time="4 min ago" action-label="View logs">Search index</ki-notification>
</ki-notification-center></div>`,
} satisfies VisualGallery;
