import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = { title: 'Elements/ki-wizard-step', component: 'ki-wizard-step' } satisfies Meta;
export default meta;

export const Playground: StoryObj = {
  render: () =>
    h(
      'ki-wizard-step',
      { label: 'Workspace', stepId: 'workspace', description: 'Give your workspace a name.' },
      h('ki-input', { name: 'workspace', label: 'Name', value: 'Studio', required: true }),
    ),
};
