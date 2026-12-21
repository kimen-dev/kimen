import en from '#kimen-shared/locale-en';
import es from '#kimen-shared/locale-es';
import { registerLocale } from '#kimen-shared/locale-registry';

import { nativeLocaleDefaults } from '../native-locale-defaults.js';

registerLocale('en', nativeLocaleDefaults(en));
registerLocale('es', {
  ...es,
  'ki-markdown': { ...es['ki-markdown'], externalLinkHint: 'Se abre en una aplicación externa' },
});
