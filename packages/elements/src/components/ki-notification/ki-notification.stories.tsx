import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-notification',
  component: 'ki-notification',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

export const Playground: StoryObj = {
  render: () => (
    <ki-notification-center open>
      <ki-notification
        value="deployment"
        heading="Deploy failed"
        group="Today"
        time="4 min ago"
        actionLabel="View logs"
      >
        Search index
      </ki-notification>
    </ki-notification-center>
  ),
};
