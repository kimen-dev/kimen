import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { layoutsHtml, navigationDrawerHtml } from './examples';

const meta = { title: 'Elements/ki-app-shell', component: 'ki-app-shell' } satisfies Meta;
export default meta;

export const Layouts: StoryObj = {
  render: () => h('div', { innerHTML: layoutsHtml }),
};

export const NavigationDrawer: StoryObj = {
  render: () => h('div', { style: { maxInlineSize: '380px' }, innerHTML: navigationDrawerHtml }),
};
