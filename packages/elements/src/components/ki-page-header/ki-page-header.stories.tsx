import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

import gallery from './gallery';

const meta = {
  title: 'Elements/ki-page-header',
  component: 'ki-page-header',
} satisfies Meta;

export default meta;

export const States: StoryObj = {
  render: () => h('div', { innerHTML: gallery.html }),
};
