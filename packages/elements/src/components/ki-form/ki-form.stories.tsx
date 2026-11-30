import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = { title: 'Elements/ki-form', component: 'ki-form' } satisfies Meta;
export default meta;

export const Playground: StoryObj = {
  render: () =>
    h(
      'ki-form',
      {
        heading: 'Contact details',
        message: 'Tell us where to send the receipt.',
        fieldGrid: true,
      },
      h('ki-input', { label: 'Name', name: 'name', value: 'Alex', required: true }),
      h('ki-input', { label: 'Email', name: 'email', type: 'email', required: true }),
    ),
};
