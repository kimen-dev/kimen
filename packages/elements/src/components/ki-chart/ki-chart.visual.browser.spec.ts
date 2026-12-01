import { runVisualSuite } from '../../../browser-tests/visual/harness';
import { defineCustomElement } from '../../../dist/components/ki-chart.js';
import { advancedGallery } from './gallery';

runVisualSuite({ component: 'ki-chart', scheme: 'light' });
runVisualSuite({
  name: 'ki-chart-advanced',
  scheme: 'light',
  gallery: advancedGallery,
  define: [defineCustomElement],
});
