import '../../../icons/layout-dashboard.js';
import '../../../icons/rocket.js';
import '../../../icons/settings.js';

import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<ki-command-palette open>
  <ki-command value="deploy" group="Actions" icon-name="rocket" shortcut="Mod+D">Deploy Billing API</ki-command>
  <ki-command value="ask" group="Actions" shortcut="Mod+J">Ask the agent</ki-command>
  <ki-command value="overview" group="Go to" icon-name="layout-dashboard">Overview</ki-command>
  <ki-command value="settings" group="Go to" icon-name="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>`,
} satisfies VisualGallery;
