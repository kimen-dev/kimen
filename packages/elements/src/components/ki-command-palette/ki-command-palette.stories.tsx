import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-command-palette',
  component: 'ki-command-palette',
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
        <ki-command value="deploy" group="Actions" icon="rocket" shortcut="Mod+D">
          Deploy Billing API
        </ki-command>
        <ki-command value="ask" group="Actions" shortcut="Mod+J">
          Ask the agent
        </ki-command>
        <ki-command value="overview" group="Go to" icon="layout-dashboard">
          Overview
        </ki-command>
        <ki-command value="settings" group="Go to" icon="settings" shortcut="Mod+,">
          Settings
        </ki-command>
      </ki-command-palette>
    </div>
  ),
};

export const Empty: StoryObj = {
  render: () => (
    <div>
      <button type="button" onClick={openPalette}>
        Open empty palette
      </button>
      <ki-command-palette />
    </div>
  ),
};
