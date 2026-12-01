import { defineAllComponents } from '../../../browser-tests/all-components';
import { runVisualSuite } from '../../../browser-tests/visual/harness';
import { drawerGallery } from './gallery';

runVisualSuite({ component: 'ki-app-shell', scheme: 'dark' });
runVisualSuite({
  name: 'ki-app-shell-drawer',
  gallery: drawerGallery,
  define: [defineAllComponents],
  scheme: 'dark',
});
