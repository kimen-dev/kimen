import '../../../icons/settings.js';

import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<ki-command-palette open>
  <ki-command value="settings" group="Go to" icon-name="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>`,
} satisfies VisualGallery;
