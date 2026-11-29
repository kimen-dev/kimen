import { runVisualSuite } from '../../../browser-tests/visual/harness';
import { defineCustomElement } from '../../../dist/components/ki-details.js';
import { detailsVisualGallery } from './gallery';

runVisualSuite({
  name: 'ki-details',
  scheme: 'dark',
  gallery: detailsVisualGallery,
  define: [defineCustomElement],
});
