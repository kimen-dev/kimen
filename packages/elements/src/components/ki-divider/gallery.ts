import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: [
    // Stacked sections separated by horizontal rules (onmars resolves
    // --ki-divider-radius to the round cap).
    '<ki-stack gap="zero">' +
      '<div>Profile</div>' +
      '<ki-divider></ki-divider>' +
      '<div>Notifications</div>' +
      '<ki-divider></ki-divider>' +
      '<div>Billing</div>' +
      '</ki-stack>',
    // Toolbar: vertical rules stretch to the explicit row cross size.
    '<ki-stack direction="row" align="stretch" gap="xl" style="min-block-size:24px;">' +
      '<div>Edit</div>' +
      '<ki-divider orientation="vertical"></ki-divider>' +
      '<div>Share</div>' +
      '<ki-divider orientation="vertical"></ki-divider>' +
      '<div>Delete</div>' +
      '</ki-stack>',
  ].join(''),
} satisfies VisualGallery;
