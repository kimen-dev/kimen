import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = { title: 'Elements/ki-color-picker', component: 'ki-color-picker' } satisfies Meta;
export default meta;

export const Playground: StoryObj = {
  render: () =>
    h('ki-color-picker', {
      label: 'Accent colour',
      name: 'accent',
      value: '#bc4c26',
      swatches: '#bc4c26,#1a9a8a,#4a63c7',
    }),
};
