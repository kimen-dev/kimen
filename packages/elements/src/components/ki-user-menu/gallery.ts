import '../../../icons/settings.js';
import '../../../icons/user.js';

import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  minHeight: 450,
  html: `<div style="padding-inline-start:clamp(0px, calc(100% - var(--ki-button-lg-height)), var(--ki-size-surface-xs))"><ki-user-menu name="Mars" email="mars@example.com" workspace="Acme Studio" theme="system" open>
  <ki-menu-item value="profile"><ki-icon slot="start" name="user"></ki-icon>Profile</ki-menu-item>
  <ki-menu-item value="settings" shortcut="Mod+,"><ki-icon slot="start" name="settings"></ki-icon>Settings</ki-menu-item>
  <ki-menu-item value="help">Help and docs</ki-menu-item>
</ki-user-menu></div><ki-user-menu name="Ana García" theme="dark"></ki-user-menu>`,
} satisfies VisualGallery;
