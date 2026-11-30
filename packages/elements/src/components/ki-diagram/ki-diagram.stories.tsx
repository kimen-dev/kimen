import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

import type { KiDiagram } from './ki-diagram';

type Args = Required<Pick<KiDiagram, 'source' | 'heading' | 'description' | 'view'>>;

const meta = {
  title: 'Elements/ki-diagram',
  component: 'ki-diagram',
  args: {
    heading: 'Order lifecycle',
    description: 'Orders that need attention return for review.',
    source:
      'flowchart LR\nA[Order] --> B{Ready?}\nB -- Yes --> C[Ship]\nB -- No --> D[Review] --> B',
    view: 'diagram',
  },
  render: ({ source, heading, description, view }) => (
    <ki-diagram source={source} heading={heading} description={description} view={view} />
  ),
} satisfies Meta<Args>;

export default meta;

export const Flowchart: StoryObj<Args> = {};
export const Source: StoryObj<Args> = { args: { view: 'source' } };
export const Sequence: StoryObj<Args> = {
  args: {
    heading: 'Order lookup',
    description: 'The service returns the current status to the customer.',
    source:
      'sequenceDiagram\nactor C as Customer\nparticipant S as Service\nC->>S: Look up order\nS-->>C: Shipped',
  },
};
export const State: StoryObj<Args> = {
  args: {
    heading: 'Order lifecycle',
    description: 'Archived orders reach the final state.',
    source: 'stateDiagram-v2\n[*] --> Open\nOpen --> Closed: Archive\nClosed --> [*]',
  },
};
export const Unsupported: StoryObj<Args> = {
  args: { source: 'flowchart LR\nA --> B\nsubgraph Draft' },
};
