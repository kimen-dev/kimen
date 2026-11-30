import '../../../icons/settings.js';
import '../../../icons/user.js';

import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-user-menu',
  component: 'ki-user-menu',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

export const Playground: StoryObj = {
  render: () => (
    <ki-user-menu name="Mars" email="mars@example.com" workspace="Acme Studio" theme="system" open>
      <ki-menu-item value="profile">
        <ki-icon slot="start" name="user"></ki-icon>Profile
      </ki-menu-item>
      <ki-menu-item value="settings" shortcut="Mod+,">
        <ki-icon slot="start" name="settings"></ki-icon>Settings
      </ki-menu-item>
      <ki-menu-item value="help">Help and docs</ki-menu-item>
    </ki-user-menu>
  ),
};
