import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

import gallery from './gallery';

const meta = {
  title: 'Elements/ki-toc',
  component: 'ki-toc',
} satisfies Meta;

export default meta;

export const States: StoryObj = {
  render: () => h('div', { innerHTML: gallery.html }),
};
