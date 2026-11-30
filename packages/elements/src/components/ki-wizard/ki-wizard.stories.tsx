import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = { title: 'Elements/ki-wizard', component: 'ki-wizard' } satisfies Meta;
export default meta;

export const Playground: StoryObj = {
  render: () =>
    h(
      'ki-wizard',
      { label: 'Set up a workspace' },
      h(
        'ki-wizard-step',
        { stepId: 'workspace', label: 'Workspace', description: 'Give your workspace a name.' },
        h('ki-input', { name: 'workspace', label: 'Name', value: 'Studio', required: true }),
      ),
      h('ki-wizard-step', { stepId: 'review', label: 'Review' }, 'Check the workspace settings.'),
    ),
};
