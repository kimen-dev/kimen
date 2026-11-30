import '../../../icons/circle-x.js';

import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-notification-center',
  component: 'ki-notification-center',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

export const Playground: StoryObj = {
  render: () => (
    <ki-notification-center
      open
      settingsLabel="Notification settings"
      viewAllLabel="View all notifications"
    >
      <ki-notification
        value="mention"
        heading="Ana mentioned you"
        group="Today"
        time="4 min ago"
        actor="AG"
        mention
      >
        Can you check the dark palette?
      </ki-notification>
      <ki-notification
        value="deployment"
        heading="Deploy failed"
        group="Today"
        time="18 min ago"
        iconName="circle-x"
        actionLabel="View logs"
      >
        Search index
      </ki-notification>
      <ki-notification
        value="report"
        heading="Weekly report is ready"
        group="Earlier"
        time="Yesterday"
        read
      ></ki-notification>
    </ki-notification-center>
  ),
};

export const Empty: StoryObj = {
  render: () => <ki-notification-center open />,
};
