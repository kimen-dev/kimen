import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: '<div style="margin-block-end: 1rem"><ki-description-list layout="rows" label="Deployment">\n  <ki-description name="Service">Billing API</ki-description>\n  <ki-description name="Status"><ki-badge size="sm" tone="success">Passed</ki-badge></ki-description>\n  <ki-description name="Commit"><code>9f3c2e1</code><ki-copy-button size="xs" variant="quaternary" value="9f3c2e1" label="Copy commit"></ki-copy-button></ki-description>\n</ki-description-list></div><div style="margin-block-end: 1rem"><ki-description-list layout="columns" density="compact" label="Deployment">\n  <ki-description name="Service">Billing API</ki-description>\n  <ki-description name="Status"><ki-badge size="sm" tone="success">Passed</ki-badge></ki-description>\n  <ki-description name="Commit"><code>9f3c2e1</code><ki-copy-button size="xs" variant="quaternary" value="9f3c2e1" label="Copy commit"></ki-copy-button></ki-description>\n</ki-description-list></div>',
  width: 500,
} satisfies VisualGallery;
