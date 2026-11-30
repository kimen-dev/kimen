import { row } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: [
    '<p>Read the <ki-link href="#catalog">catalog contract</ki-link>, or browse ' +
      '<ki-link href="https://github.com/kimen-dev/kimen" external>the source on GitHub</ki-link>.</p>',
    row(
      '<ki-link href="#catalog" underline="hover">Documentation</ki-link>' +
        '<ki-link href="#changelog" variant="neutral" underline="hover">Changelog</ki-link>',
    ),
    '<p>Read the <ki-link><a href="#catalog">catalog contract</a></ki-link> in script-free HTML.</p>',
    row(
      '<ki-link underline="hover"><a href="#catalog">Documentation</a></ki-link>' +
        '<ki-link variant="neutral" underline="hover"><a href="#changelog">Changelog</a></ki-link>',
    ),
  ].join(''),
  // Keep the running-text sample inside the shared audit's mobile viewport.
  width: 400,
} satisfies VisualGallery;
