import { runVisualSuite } from './visual/harness';
import { searchFocusGallery } from './visual/search-focus';

runVisualSuite({ ...searchFocusGallery, scheme: 'light' });
