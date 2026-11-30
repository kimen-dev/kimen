import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: '<div style="margin-block-end: 1rem"><ki-toc for="deploy-guide">\n  <nav aria-label="On this page">\n    <a href="#prepare-release">Prepare</a>\n    <a href="#verify-release">Verify</a>\n  </nav>\n</ki-toc>\n<article id="deploy-guide" tabindex="0" style="block-size:10rem;overflow:auto" aria-label="Release guide">\n  <h2 id="prepare-release">Prepare</h2>\n  <p>Review the checks and select the release.</p>\n  <h3 id="verify-environment">Check the environment</h3>\n  <p>Confirm the services and the active configuration.</p>\n  <h2 id="verify-release">Verify</h2>\n  <p>Check that the deployment reports healthy.</p>\n</article></div>',
  width: 500,
} satisfies VisualGallery;
