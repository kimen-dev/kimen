import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

import type { KiWorkflow } from './ki-workflow';
import type { KiWorkflowChangeDetail, KiWorkflowNodeData } from './workflow-graph';

type Args = Pick<KiWorkflow, 'label' | 'editable'>;

const meta = {
  title: 'Elements/ki-workflow',
  component: 'ki-workflow',
  args: { label: 'Urgent tickets', editable: false },
} satisfies Meta<Args>;

export default meta;

const nodes: readonly KiWorkflowNodeData[] = [
  { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 80, status: 'done' },
  { id: 'classify', type: 'Agent', title: 'Classify ticket', x: 184, y: 80, status: 'running' },
  { id: 'page', type: 'Action', title: 'Page on-call', x: 376, y: 0 },
  { id: 'backlog', type: 'Action', title: 'Add to backlog', x: 376, y: 160 },
];

function applyEdit(event: CustomEvent<KiWorkflowChangeDetail>) {
  const workflow = event.currentTarget as HTMLKiWorkflowElement;
  workflow.nodes = event.detail.nodes;
  workflow.edges = event.detail.edges;
}

export const ReadOnly: StoryObj<Args> = {
  render: (args) => (
    <ki-workflow
      {...args}
      nodes={nodes}
      selected="classify"
      edges={[
        { from: 'ticket', to: 'classify', state: 'done' },
        { from: 'classify', to: 'page', label: 'Urgent', state: 'active' },
        { from: 'classify', to: 'backlog', label: 'Standard' },
      ]}
    />
  ),
};

export const Editable: StoryObj<Args> = {
  args: { editable: true },
  render: (args) => (
    <ki-workflow
      {...args}
      nodes={nodes}
      selected="classify"
      edges={[{ from: 'ticket', to: 'classify' }]}
      onKi-change={applyEdit}
    />
  ),
};

export const Empty: StoryObj<Args> = {
  render: (args) => <ki-workflow {...args} />,
};
