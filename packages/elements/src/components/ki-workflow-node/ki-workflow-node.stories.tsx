import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

import type { KiWorkflowNode } from './ki-workflow-node';

type Args = Pick<KiWorkflowNode, 'heading' | 'type' | 'status' | 'selected'>;

const meta = {
  title: 'Elements/ki-workflow-node',
  component: 'ki-workflow-node',
  args: { heading: 'Classify ticket', type: 'Agent', status: 'running', selected: false },
} satisfies Meta<Args>;

export default meta;

export const Running: StoryObj<Args> = {
  render: (args) => <ki-workflow-node {...args} />,
};

export const Selected: StoryObj<Args> = {
  args: { selected: true },
  render: (args) => <ki-workflow-node {...args} />,
};

export const Statuses: StoryObj<Args> = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ki-space-xl)' }}>
      <ki-workflow-node type="Trigger" heading="New ticket" />
      <ki-workflow-node type="Agent" heading="Classify ticket" status="running" />
      <ki-workflow-node
        type="Action"
        heading="Page on-call"
        status="done"
        statusText="Done · 1.2 s"
      />
      <ki-workflow-node type="Action" heading="Add to backlog" status="waiting" />
      <ki-workflow-node type="Action" heading="Send notification" status="failed" />
    </div>
  ),
};
