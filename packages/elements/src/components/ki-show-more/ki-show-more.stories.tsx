import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

import gallery from './gallery';

const meta = {
  title: 'Elements/ki-show-more',
  component: 'ki-show-more',
} satisfies Meta;

export default meta;

export const States = {
  render: () => h('div', { style: { maxInlineSize: '32rem' }, innerHTML: gallery.html }),
} satisfies StoryObj;
