import { defineAllComponents } from '../../../browser-tests/all-components';
import { runVisualSuite } from '../../../browser-tests/visual/harness';
import { openFilterGallery } from './gallery';

runVisualSuite({ component: 'ki-filter-bar', scheme: 'light' });
runVisualSuite({
  name: 'ki-filter-bar-menu',
  gallery: openFilterGallery,
  define: [defineAllComponents],
  scheme: 'light',
});
