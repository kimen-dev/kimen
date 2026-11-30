import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<ki-command-palette open>
  <ki-command value="deploy" group="Actions" icon="rocket" shortcut="Mod+D">Deploy Billing API</ki-command>
  <ki-command value="ask" group="Actions" shortcut="Mod+J">Ask the agent</ki-command>
  <ki-command value="overview" group="Go to" icon="layout-dashboard">Overview</ki-command>
  <ki-command value="settings" group="Go to" icon="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>`,
} satisfies VisualGallery;
