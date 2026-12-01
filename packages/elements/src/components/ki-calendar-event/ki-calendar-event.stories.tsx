import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta: Meta = {
  title: 'Elements/ki-calendar-event',
  component: 'ki-calendar-event',
};
export default meta;
type Story = StoryObj;

const calendar = (view: 'month' | 'week' | 'day') => (
  <ki-calendar date="2026-11-18" view={view} locale="en-GB">
    <ki-calendar-event
      eventId="review"
      heading="Design review"
      start="2026-11-18T14:30"
      calendar="Design"
    />
    <ki-calendar-event
      eventId="deploy"
      heading="Deploy window"
      start="2026-11-18T15:00"
      calendar="Engineering"
    />
    <ki-calendar-event
      eventId="retro"
      heading="Retrospective"
      start="2026-11-18T16:00"
      calendar="Team"
    />
  </ki-calendar>
);

export const Month: Story = { render: () => calendar('month') };
export const Week: Story = { render: () => calendar('week') };
export const Day: Story = { render: () => calendar('day') };
