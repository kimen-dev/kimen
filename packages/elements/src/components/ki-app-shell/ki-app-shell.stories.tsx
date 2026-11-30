import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import gallery, { drawerGallery } from './gallery';

const meta = { title: 'Elements/ki-app-shell', component: 'ki-app-shell' } satisfies Meta;
export default meta;

export const Layouts: StoryObj = {
  render: () => h('div', { innerHTML: gallery.html }),
};

export const NavigationDrawer: StoryObj = {
  render: () => h('div', { style: { maxInlineSize: '380px' }, innerHTML: drawerGallery.html }),
};
