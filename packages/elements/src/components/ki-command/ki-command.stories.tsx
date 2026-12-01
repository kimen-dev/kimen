import '../../../icons/settings.js';

import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-command',
  component: 'ki-command',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

function openPalette(event: MouseEvent): void {
  if (event.currentTarget instanceof HTMLElement) {
    event.currentTarget.nextElementSibling?.setAttribute('open', '');
  }
}

export const Playground: StoryObj = {
  render: () => (
    <div>
      <button type="button" onClick={openPalette}>
        Open command palette
      </button>
      <ki-command-palette>
        <ki-command value="settings" group="Go to" iconName="settings" shortcut="Mod+,">
          Settings
        </ki-command>
      </ki-command-palette>
    </div>
  ),
};
